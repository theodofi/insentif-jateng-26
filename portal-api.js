(() => {
    const monitorMethods = new Set(['ambilDataSheetPengumpulanIndex2']);
    const monitorWorkflows = new Set([
        'ajuanJanJun',
        'ajuanJulDes',
        'berjalanJanJun',
        'berjalanJulDes',
        'ajuanSpkkJanJun',
        'ajuanSpkkJulDes',
        'berjalanSpkkJanJun',
        'berjalanSpkkJulDes'
    ]);
    const adminMethods = new Set([
        'ambilDataAntreanAdmin',
        'ambilDaftarPDF',
        'cekJumlahBaris',
        'inisialisasiCetakBatch',
        'prosesSatuBarisPDFWeb',
        'simpanStatusVerval'
    ]);
    const requestTimeout = 60000;
    const adminSessionKey = 'portal-admin-session';
    const adminIdleTimeout = 60 * 60 * 1000;
    const activityStorageInterval = 30000;
    let adminCredential;
    let adminSessionExpiryTimer;
    let lastActivityStorageWrite = 0;
    let activityTrackingEnabled = false;
    let activeWorkflow;
    let authGate;
    let authMessage;
    let googleButton;
    let identityScriptPromise;
    let identityInitialized = false;
    let googleCredentialHandler;

    async function request(workflow, parameters, method) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), requestTimeout);
        const target = new URL('/.netlify/functions/portal-api', window.location.origin);
        let url = target.toString();
        const options = {
            method,
            cache: 'no-store',
            credentials: 'omit',
            referrerPolicy: 'no-referrer',
            signal: controller.signal
        };

        if (method === 'GET') {
            target.searchParams.set('workflow', workflow);
            Object.entries(parameters).forEach(([key, value]) => {
                target.searchParams.set(key, String(value));
            });
            url = target.toString();
        } else {
            parameters.workflow = workflow;
            options.headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
            options.body = new URLSearchParams(parameters);
        }

        try {
            const response = await fetch(method === 'GET' ? url : target.toString(), options);
            let payload;
            try {
                payload = await response.json();
            } catch {
                throw new Error('api_invalid_response');
            }
            if (!response.ok) throw new Error(payload?.error || 'api_request_failed');
            if (!payload || payload.ok !== true) {
                throw new Error(payload?.error || 'api_request_failed');
            }
            return payload;
        } catch (error) {
            if (error.name === 'AbortError') throw new Error('api_timeout');
            throw error;
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    function showApiError(error) {
        const messages = {
            api_not_configured: 'Konfigurasi API belum lengkap.',
            api_timeout: 'Server merespons terlalu lama. Silakan coba lagi.',
            forbidden: 'Akun Google ini tidak memiliki akses admin.',
            auth_verification_failed: 'Server tidak dapat menghubungi layanan verifikasi Google. Silakan coba lagi nanti.',
            server_error: 'Server mengalami kesalahan. Silakan coba lagi nanti.',
            upstream_timeout: 'Server merespons terlalu lama. Silakan coba lagi.',
            upstream_unavailable: 'Server tidak dapat dihubungi. Silakan coba lagi nanti.',
            api_invalid_response: 'Server mengirim respons yang tidak valid. Silakan coba lagi.',
            api_request_failed: 'Permintaan gagal. Silakan coba lagi.',
            auth_not_configured: 'Client ID Google belum dikonfigurasi.',
            invalid_admin_token: 'Sesi Google tidak valid. Silakan masuk kembali.',
            session_storage_unavailable: 'Penyimpanan browser tidak tersedia. Izinkan penyimpanan situs lalu coba lagi.',
            bad_request: 'Permintaan tidak valid.'
        };
        return messages[error.message] || 'Gagal menghubungi server. Periksa koneksi lalu coba lagi.';
    }

    function safeProfilePicture(value) {
        try {
            const url = new URL(value);
            if (url.protocol === 'https:' &&
                (url.hostname === 'googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com'))) {
                return url.href;
            }
        } catch {
            return '';
        }
        return '';
    }

    function readGoogleProfile(credential) {
        try {
            const encodedPayload = credential.split('.')[1];
            if (!encodedPayload) return { name: '', picture: '' };
            let base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
            base64 += '='.repeat((4 - base64.length % 4) % 4);
            const bytes = Uint8Array.from(window.atob(base64), character => character.charCodeAt(0));
            const claims = JSON.parse(new TextDecoder().decode(bytes));
            return {
                name: typeof claims.name === 'string' ? claims.name.trim() : '',
                picture: safeProfilePicture(claims.picture)
            };
        } catch {
            return { name: '', picture: '' };
        }
    }

    function dispatchSessionChanged(detail = {}) {
        window.dispatchEvent(new CustomEvent('portal-session-changed', { detail }));
    }

    function stopAdminActivityTracking() {
        window.clearTimeout(adminSessionExpiryTimer);
        adminSessionExpiryTimer = undefined;
        if (!activityTrackingEnabled) return;
        ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(type => {
            document.removeEventListener(type, recordAdminActivity, true);
        });
        activityTrackingEnabled = false;
        lastActivityStorageWrite = 0;
    }

    function scheduleAdminSessionExpiry(lastActivity) {
        window.clearTimeout(adminSessionExpiryTimer);
        const remaining = adminIdleTimeout - (Date.now() - lastActivity);
        if (remaining <= 0) {
            clearAdminSession();
            dispatchSessionChanged({ reason: 'idle' });
            return;
        }
        adminSessionExpiryTimer = window.setTimeout(() => {
            try {
                getAdminSession();
            } catch (error) {
                window.dispatchEvent(new CustomEvent('portal-toast', {
                    detail: showApiError(error)
                }));
            }
        }, remaining + 1);
    }

    function recordAdminActivity(event) {
        if (event.isTrusted === false) return;
        const now = Date.now();
        if (now - lastActivityStorageWrite < activityStorageInterval) return;
        let stored;
        try {
            stored = window.localStorage.getItem(adminSessionKey);
            if (!stored) return;
            const session = JSON.parse(stored);
            if (!session || typeof session.credential !== 'string') return;
            const lastActivity = Number(session.lastActivity) || now;
            if (now - lastActivity >= adminIdleTimeout) {
                clearAdminSession();
                dispatchSessionChanged({ reason: 'idle' });
                return;
            }
            session.lastActivity = now;
            window.localStorage.setItem(adminSessionKey, JSON.stringify(session));
            lastActivityStorageWrite = now;
            scheduleAdminSessionExpiry(now);
        } catch (error) {
            window.dispatchEvent(new CustomEvent('portal-toast', {
                detail: showApiError(error)
            }));
        }
    }

    function startAdminActivityTracking() {
        if (activityTrackingEnabled) return;
        ['pointerdown', 'keydown', 'touchstart', 'scroll', 'mousemove'].forEach(type => {
            document.addEventListener(type, recordAdminActivity, { capture: true, passive: true });
        });
        activityTrackingEnabled = true;
    }

    window.addEventListener('storage', event => {
        if (event.key !== adminSessionKey && event.key !== null) return;
        if (event.newValue === null) {
            stopAdminActivityTracking();
            dispatchSessionChanged();
            return;
        }
        try {
            getAdminSession();
            dispatchSessionChanged();
        } catch (error) {
            window.dispatchEvent(new CustomEvent('portal-toast', {
                detail: showApiError(error)
            }));
        }
    });

    function getAdminSession() {
        let stored;
        try {
            stored = window.localStorage.getItem(adminSessionKey);
            if (!stored) {
                stored = window.sessionStorage.getItem(adminSessionKey);
                if (stored) {
                    window.localStorage.setItem(adminSessionKey, stored);
                    window.sessionStorage.removeItem(adminSessionKey);
                }
            }
        } catch {
            throw new Error('session_storage_unavailable');
        }
        if (!stored) return null;
        try {
            const session = JSON.parse(stored);
            if (session && typeof session.credential === 'string' && typeof session.email === 'string') {
                const lastActivity = Number(session.lastActivity) || Date.now();
                if (Date.now() - lastActivity >= adminIdleTimeout) {
                    clearAdminSession();
                    dispatchSessionChanged({ reason: 'idle' });
                    return null;
                }
                if (session.lastActivity !== lastActivity) {
                    session.lastActivity = lastActivity;
                    window.localStorage.setItem(adminSessionKey, JSON.stringify(session));
                }
                startAdminActivityTracking();
                scheduleAdminSessionExpiry(lastActivity);
                const profile = readGoogleProfile(session.credential);
                return {
                    ...session,
                    name: typeof session.name === 'string' && session.name.trim() ?
                        session.name.trim() : profile.name,
                    picture: safeProfilePicture(session.picture) || profile.picture
                };
            }
            clearAdminSession();
            return null;
        } catch {
            clearAdminSession();
            return null;
        }
    }

    function saveAdminSession(session) {
        const previous = getAdminSession();
        const profile = readGoogleProfile(session.credential);
        const sameCredential = previous?.credential === session.credential;
        const savedSession = {
            credential: session.credential,
            email: session.email,
            lastActivity: Date.now(),
            name: profile.name || (
                typeof session.name === 'string' ? session.name.trim() : ''
            ) || (sameCredential ? previous.name || '' : ''),
            picture: safeProfilePicture(session.picture) ||
                (sameCredential ? safeProfilePicture(previous.picture) : '') ||
                profile.picture
        };
        try {
            window.localStorage.setItem(adminSessionKey, JSON.stringify(savedSession));
            window.sessionStorage.removeItem(adminSessionKey);
        } catch {
            throw new Error('session_storage_unavailable');
        }
        lastActivityStorageWrite = savedSession.lastActivity;
        startAdminActivityTracking();
        scheduleAdminSessionExpiry(savedSession.lastActivity);
        return savedSession;
    }

    function clearAdminSession() {
        adminCredential = undefined;
        stopAdminActivityTracking();
        try {
            window.localStorage.removeItem(adminSessionKey);
            window.sessionStorage.removeItem(adminSessionKey);
        } catch {
            throw new Error('session_storage_unavailable');
        }
    }

    async function authenticateAdmin(credential) {
        if (typeof credential !== 'string' || !credential || credential.length > 8192) {
            throw new Error('invalid_admin_token');
        }
        const result = await request('berjalanJanJun', { action: 'auth', credential }, 'POST');
        const email = String(result.email || '').trim();
        if (!email) throw new Error('api_invalid_response');
        return { email };
    }

    function createAuthGate(workflow) {
        if (authGate?.isConnected) {
            activeWorkflow = workflow;
            return authGate;
        }
        const overlay = document.createElement('div');
        overlay.id = 'portal-admin-auth-gate';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'portal-admin-auth-title');
        overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:1rem;background:rgba(15,23,42,.72);';

        const card = document.createElement('div');
        card.style.cssText = 'width:min(100%,28rem);padding:2rem;border-radius:1rem;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.25);text-align:center;font-family:Inter,Arial,sans-serif;';
        card.innerHTML = '<h1 id="portal-admin-auth-title" style="margin:0 0 .5rem;font-size:1.35rem;color:#111827">Login Admin</h1>' +
            '<p style="margin:0 0 1.25rem;color:#4b5563;font-size:.95rem">Masuk dengan akun Google yang terdaftar sebagai admin.</p>' +
            '<div id="portal-admin-google-button" style="display:flex;justify-content:center;min-height:44px"></div>' +
            '<p id="portal-admin-auth-message" role="status" aria-live="polite" style="margin:1rem 0 0;color:#b91c1c;font-size:.875rem"></p>';
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        authGate = overlay;
        authMessage = card.querySelector('#portal-admin-auth-message');
        googleButton = card.querySelector('#portal-admin-google-button');
        activeWorkflow = workflow;
        return overlay;
    }

    function loadGoogleIdentity() {
        if (window.google?.accounts?.id) return Promise.resolve();
        if (identityScriptPromise) return identityScriptPromise;

        identityScriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.defer = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error('identity_script_failed'));
            document.head.appendChild(script);
        });
        return identityScriptPromise;
    }

    async function acceptGoogleCredential(response) {
        if (!response?.credential || !authMessage) return;
        authMessage.textContent = 'Memverifikasi akun...';
        try {
            const result = await request(activeWorkflow, {
                action: 'auth',
                credential: response.credential
            }, 'POST');
            adminCredential = response.credential;
            saveAdminSession({ credential: response.credential, email: result.email });
            authMessage.textContent = '';
            authGate.hidden = true;
            authGate.style.display = 'none';
            window.dispatchEvent(new CustomEvent('portal-admin-ready', { detail: { email: result.email } }));
        } catch (error) {
            adminCredential = undefined;
            authMessage.textContent = showApiError(error);
        }
    }

    async function openAuthGate() {
        if (!authGate) createAuthGate(activeWorkflow);
        authGate.hidden = false;
        authGate.style.display = 'flex';
        authMessage.textContent = '';
        googleButton.replaceChildren();

        try {
            await renderGoogleButton(googleButton, acceptGoogleCredential);
        } catch {
            authMessage.textContent = showApiError(new Error(
                window.PORTAL_CONFIG?.googleOAuthClientId?.startsWith('REPLACE_') ||
                !window.PORTAL_CONFIG?.googleOAuthClientId
                    ? 'auth_not_configured'
                    : 'identity_script_failed'
            ));
        }
    }

    async function initializeAdmin(workflow) {
        if (!monitorWorkflows.has(workflow)) throw new Error('bad_request');
        activeWorkflow = workflow;
        const session = getAdminSession();
        let sessionError;
        if (session) {
            try {
                // Every admin call re-verifies the credential server-side, so a
                // separate auth round trip is skipped; a forbidden reply reopens the gate.
                adminCredential = session.credential;
                window.dispatchEvent(new CustomEvent('portal-admin-ready', { detail: { email: session.email } }));
                return;
            } catch (error) {
                adminCredential = undefined;
                if (error.message === 'forbidden') clearAdminSession();
                else sessionError = error;
            }
        }
        createAuthGate(workflow);
        await openAuthGate();
        if (sessionError) authMessage.textContent = showApiError(sessionError);
    }

    function disposeAdmin() {
        adminCredential = undefined;
        activeWorkflow = undefined;
        authGate?.remove();
        authGate = undefined;
        authMessage = undefined;
        googleButton = undefined;
        googleCredentialHandler = undefined;
    }

    async function publicCall(functionName, args, options = {}) {
        if (!monitorMethods.has(functionName) || !Array.isArray(args) || args.length !== 0 ||
            !options || typeof options !== 'object') {
            throw new Error('bad_request');
        }
        const page = Number(options.page === undefined ? 1 : options.page);
        const pageSize = Number(options.pageSize === undefined ? 12 : options.pageSize);
        const query = String(options.q || '');
        const status = String(options.status || '');
        const workflow = options.workflow || document.body.dataset.portalWorkflow;
        if (
            !Number.isInteger(page) || page < 1 ||
            !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50 ||
            query.length > 100 ||
            !['', 'sudah', 'belum', 'perbaikan', 'catatan'].includes(status) ||
            !monitorWorkflows.has(workflow)) {
            throw new Error('bad_request');
        }
        const result = await request(workflow, {
            action: 'monitor',
            page,
            pageSize,
            q: query,
            status
        }, 'GET');
        return result.data;
    }

    async function adminCall(functionName, args, workflow = activeWorkflow) {
        if (!adminCredential) throw new Error('invalid_admin_token');
        if (!adminMethods.has(functionName) || !monitorWorkflows.has(workflow)) throw new Error('bad_request');
        return request(workflow, {
            action: 'admin',
            method: functionName,
            args: JSON.stringify(args),
            credential: adminCredential
        }, 'POST').then((result) => result.data).catch(error => {
            if (error.message === 'forbidden') {
                adminCredential = undefined;
                clearAdminSession();
                void openAuthGate();
            }
            throw error;
        });
    }

    async function getAdminPaymentStatuses() {
        if (!adminCredential) throw new Error('invalid_admin_token');
        try {
            return await request('teacherSearch', {
                action: 'admin-payment-statuses',
                credential: adminCredential
            }, 'POST');
        } catch (error) {
            if (error.message === 'forbidden') {
                adminCredential = undefined;
                clearAdminSession();
                void openAuthGate();
            }
            throw error;
        }
    }

    async function renderGoogleButton(container, credentialHandler) {
        if (!(container instanceof HTMLElement) || typeof credentialHandler !== 'function') {
            throw new Error('bad_request');
        }
        const clientId = window.PORTAL_CONFIG?.googleOAuthClientId;
        if (!clientId || clientId.startsWith('REPLACE_')) throw new Error('auth_not_configured');
        await loadGoogleIdentity();
        googleCredentialHandler = credentialHandler;
        if (!identityInitialized) {
            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: response => {
                    if (googleCredentialHandler) void googleCredentialHandler(response);
                },
                auto_select: false,
                cancel_on_tap_outside: false
            });
            identityInitialized = true;
        }
        container.replaceChildren();
        window.google.accounts.id.renderButton(container, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
            width: 260
        });
    }

    window.portalApi = Object.freeze({
        initializeAdmin,
        authenticateAdmin,
        renderGoogleButton,
        getAdminSession,
        saveAdminSession,
        clearAdminSession,
        disposeAdmin,
        publicCall,
        adminCall,
        getAdminPaymentStatuses,
        showApiError
    });
})();
