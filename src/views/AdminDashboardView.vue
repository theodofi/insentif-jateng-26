<script setup>
    import {
        computed,
        nextTick,
        onMounted,
        onUnmounted,
        ref,
        watch
    } from 'vue';
    import portalApi from '../services/api.js';
    const props = defineProps({
        workflow: {
            type: String,
            required: true
        },
        title: {
            type: String,
            required: true
        },
        period: {
            type: String,
            required: true
        },
        combined: {
            type: Boolean,
            default: false
        },
        audience: {
            type: String,
            default: 'guru'
        }
    });
    const isSpkk = computed(() => props.audience === 'spkk');
    const isBerjalan = computed(() => props.workflow.startsWith('berjalan'));
    const dataWorkflows = computed(() => props.combined ? [{
        workflow: props.workflow.replace(/(?:JanJun|JulDes)$/, 'JanJun'),
        period: 'Januari-Juni'
    }, {
        workflow: props.workflow.replace(/(?:JanJun|JulDes)$/, 'JulDes'),
        period: 'Juli-Desember'
    }] : [{
        workflow: props.workflow,
        period: props.period
    }]);
    const months = computed(() => (editing.value?.periode || props.period) === 'Januari-Juni' ?
        ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'] :
        ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']);
    const ajuanDocuments = [{
            id: 'cover',
            short: 'Cover',
            label: 'Cover'
        },
        {
            id: 'biodata',
            short: 'Biodata',
            label: 'Identitas Diri (Biodata)'
        },
        {
            id: 'permohonan',
            short: 'Surat Permohonan',
            label: 'Surat Permohonan Kepada Kepala Kantor Wilayah Kementerian Agama Provinsi Jawa Tengah u.p. Pembimas Kristen (Tertanggal di awal tahun, hari kerja)'
        },
        {
            id: 'sk_pengangkatan',
            short: 'SK Pengangkatan',
            label: 'Fotokopi Sah SK Pengangkatan Sebagai Guru Bukan ASN Pendidikan Agama Kristen'
        },
        {
            id: 'npsn',
            short: 'NPSN',
            label: 'Fotokopi Sah Sertifikat NPSN / Surat Keterangan NPSN dari Kepala Satuan Pendidikan'
        },
        {
            id: 'skpbm',
            short: 'SKPBM',
            label: 'Fotokopi Sah SKPBM (Surat Keputusan Pembagian Tugas Belajar Mengajar)'
        },
        {
            id: 'jadwal',
            short: 'Jadwal Pembelajaran',
            label: 'Fotokopi Sah Jadwal Pembelajaran'
        },
        {
            id: 'ijazah',
            short: 'Ijazah Pendidikan',
            label: 'Fotokopi Sah Ijazah Pendidikan Terakhir (Minimal S1 linear dengan Pendidikan Agama Kristen dan Teologi)'
        },
        {
            id: 'pernyataan',
            short: 'Surat Pernyataan',
            label: 'Surat Pernyataan belum memiliki Sertifikat Pendidik dan Guru Bukan ASN'
        },
        {
            id: 'ktp',
            short: 'KTP',
            label: 'Fotokopi Kartu Tanda Penduduk (KTP)'
        },
        {
            id: 'kk',
            short: 'KK',
            label: 'Fotokopi Kartu Keluarga (KK)'
        },
        {
            id: 'npwp',
            short: 'NPWP',
            label: 'Fotokopi NPWP'
        },
        {
            id: 'rekening',
            short: 'Buku Rekening',
            label: 'Fotokopi Buku Rekening'
        },
        {
            id: 'simpatika',
            short: 'Simpatika / Emis',
            label: 'Print Out Simpatika / Emis'
        }
    ];
    const ajuanJulDesDocuments = [{
            id: 'cover',
            short: 'Cover',
            label: 'Cover'
        },
        {
            id: 'biodata',
            short: 'Biodata',
            label: 'Biodata Diri'
        },
        {
            id: 'permohonan',
            short: 'Surat Permohonan',
            label: 'Surat Permohonan'
        },
        {
            id: 'sk_pengangkatan',
            short: 'Fotokopi Sah SK Pengangkatan',
            label: 'Fotokopi Sah SK Pengangkatan / Surat Tugas'
        },
        {
            id: 'npsn',
            short: 'NPSN',
            label: 'Fotokopi Sah Sertifikat NPSN / Surat Keterangan NPSN dari Kepala Satuan Pendidikan'
        },
        {
            id: 'skpbm',
            short: 'SKPBM',
            label: 'Fotokopi Sah SKPBM (Surat Keputusan Pembagian Tugas Belajar Mengajar)'
        },
        {
            id: 'jadwal',
            short: 'Jadwal Pembelajaran',
            label: 'Fotokopi Sah Jadwal Pembelajaran'
        },
        {
            id: 'ijazah',
            short: 'Ijazah Pendidikan',
            label: 'Fotokopi Sah Ijazah Pendidikan Terakhir (Minimal S1 linear dengan Pendidikan Agama Kristen dan Teologi)'
        },
        {
            id: 'pernyataan',
            short: 'Surat Pernyataan',
            label: 'Surat Pernyataan belum menerima TPG dan Guru Bukan ASN'
        },
        {
            id: 'ktp',
            short: 'KTP',
            label: 'Fotokopi Kartu Tanda Penduduk (KTP)'
        },
        {
            id: 'kk',
            short: 'KK',
            label: 'Fotokopi Kartu Keluarga (KK)'
        },
        {
            id: 'npwp',
            short: 'NPWP',
            label: 'Fotokopi NPWP'
        },
        {
            id: 'rekening',
            short: 'Buku Rekening',
            label: 'Fotokopi Buku Rekening'
        },
        {
            id: 'simpatika',
            short: 'Simpatika / Emis',
            label: 'Print Out Simpatika / Emis'
        }
    ];
    const normalizeText = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const allData = ref([]);
    const pdfList = ref([]);
    const loading = ref(true);
    const saving = ref(false);
    const processing = ref(false);
    const stopRequested = ref(false);
    const errorMessage = ref('');
    const processMessage = ref('');
    const query = ref('');
    const regionFilter = ref('');
    const collectionFilter = ref('');
    const verificationFilter = ref('');
    const paymentFilter = ref('');
    const pdfQuery = ref('');
    const page = ref(1);
    const pdfPage = ref(1);
    const pageSize = 10;
    const sortKey = ref('no');
    const sortAscending = ref(true);
    const editing = ref(null);
    const availableWorkflows = ref([]);
    const editStatus = ref('');
    const statusInput = ref(null);
    const spkkAjuanDocuments = [{
            id: 'cover',
            short: 'Cover',
            label: 'Cover'
        },
        {
            id: 'biodata',
            short: 'Biodata Diri',
            label: 'Biodata Diri'
        },
        {
            id: 'permohonan',
            short: 'Surat Permohonan',
            label: 'Surat Permohonan'
        },
        {
            id: 'sk_pengangkatan',
            short: 'SK Pengangkatan',
            label: 'Fotokopi Sah SK Pengangkatan'
        },
        {
            id: 'sk_pembagian_tugas',
            short: 'SK Pembagian Tugas',
            label: 'Fotokopi Sah SK Pembagian Tugas / Surat Pernyataan Bertugas setiap semester'
        },
        {
            id: 'ijazah_sma',
            short: 'Ijazah SMA',
            label: 'Fotokopi Sah Ijazah Pendidikan SMA'
        },
        {
            id: 'ktp',
            short: 'KTP',
            label: 'Fotokopi Sah KTP'
        },
        {
            id: 'kk',
            short: 'Kartu Keluarga',
            label: 'Fotokopi Sah Kartu Keluarga'
        },
        {
            id: 'rekening',
            short: 'Buku Rekening Mandiri',
            label: 'Scan Buku Rekening (Mandiri)'
        },
        {
            id: 'emis',
            short: 'Profil EMIS',
            label: 'Print out Profil EMIS'
        }
    ];
    const checklistDocuments = computed(() => {
        if (isSpkk.value) return spkkAjuanDocuments;
        return (editing.value?.workflow || props.workflow).endsWith('JulDes') ?
            ajuanJulDesDocuments :
            ajuanDocuments;
    });
    const activeTab = ref('skam');
    const previewTabs = [{
            key: 'skam',
            label: 'SKAM/SKAB',
            field: 'linkSKAM',
            title: 'SKAM/SKAB'
        },
        {
            key: 'lapkin',
            label: 'Laporan Kinerja',
            field: 'linkLapkin',
            title: 'Laporan Kinerja'
        },
        {
            key: 'hadir',
            label: 'Daftar Hadir',
            field: 'linkPresensi',
            title: 'Daftar Hadir'
        }
    ];
    const checkedDocuments = ref([]);
    const checkedMonths = ref({
        skam: [],
        lapkin: [],
        hadir: []
    });
    const canLoad = ref(false);
    let refreshTimer;
    let mounted = false;
    let activeWorkflow = '';
    function stateOf(row) {
        const collection = String(row.keterangan || '').toLowerCase();
        const review = String(row.perbaikan || '').trim().toLowerCase();
        const submitted = collection.includes('sudah') || collection.includes('lengkap');
        const complete = review === 'lengkap';
        const pendingReview = review === '' || review === 'belum dicek';
        const specialNote = review.includes('catatan khusus:');
        const correction = submitted && !complete && !pendingReview && !specialNote && !review.includes('sudah print');
        const printed = String(row.statusPrint || '').toLowerCase() === 'sudah print';
        return {
            submitted,
            complete,
            pendingReview,
            specialNote,
            correction,
            printed
        };
    }
    function summarizeRows(rows) {
        return rows.reduce((result, row) => {
            const state = stateOf(row);
            if (state.submitted) result.submitted++;
            else result.pending++;
            if (state.correction || state.specialNote) result.correction++;
            if (state.submitted && state.pendingReview) result.review++;
            if (state.submitted && state.complete && !state.printed) result.ready++;
            return result;
        }, {
            submitted: 0,
            pending: 0,
            correction: 0,
            review: 0,
            ready: 0
        });
    }
    const summary = computed(() => summarizeRows(allData.value));
    const summaryByPeriod = computed(() => dataWorkflows.value.map(source => ({
        ...source,
        available: availableWorkflows.value.includes(source.workflow),
        summary: summarizeRows(allData.value.filter(row => row.workflow === source.workflow))
    })));
    const summaryCards = [{
        key: 'submitted',
        label: 'Sudah mengumpulkan',
        cardClass: 'border-green-200 bg-green-50',
        textClass: 'text-green-800'
    }, {
        key: 'pending',
        label: 'Belum mengumpulkan',
        cardClass: 'border-red-200 bg-red-50',
        textClass: 'text-red-800'
    }, {
        key: 'correction',
        label: 'Perbaikan / catatan',
        cardClass: 'border-yellow-200 bg-yellow-50',
        textClass: 'text-yellow-900'
    }, {
        key: 'review',
        label: 'Belum diverifikasi',
        cardClass: 'border-blue-200 bg-blue-50',
        textClass: 'text-blue-800'
    }, {
        key: 'ready',
        label: 'Siap cetak PDF',
        cardClass: 'border-purple-200 bg-purple-50',
        textClass: 'text-purple-800'
    }];
    const kabKotaOptions = computed(() => [...new Map(
        allData.value
            .map(row => String(row.kabkota || '').trim())
            .filter(Boolean)
            .map(value => [normalizeText(value), value])
    ).values()].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' })));
    const paymentStatusOptions = computed(() => [...new Map(
        allData.value
            .map(row => String(row.statusPembayaran || '').trim())
            .filter(Boolean)
            .map(value => [normalizeText(value), value])
    ).values()].sort((a, b) => a.localeCompare(b, 'id', { sensitivity: 'base' })));
    const hasMissingPaymentStatus = computed(() => allData.value.some(row => !String(row.statusPembayaran || '').trim()));
    const filteredData = computed(() => {
        const keyword = query.value.trim().toLocaleLowerCase('id');
        const data = allData.value.filter(row => {
            const matchesText = !keyword || [row.nama, row.kabkota, row.satminkal]
                .some(value => String(value || '').toLocaleLowerCase('id').includes(keyword));
            const state = stateOf(row);
            const matchesRegion = !regionFilter.value ||
                normalizeText(row.kabkota) === normalizeText(regionFilter.value);
            const matchesCollection = !collectionFilter.value ||
                state.submitted === (collectionFilter.value === 'sudah');
            const matchesVerification = !verificationFilter.value ||
                (verificationFilter.value === 'lengkap' && state.complete) ||
                (verificationFilter.value === 'belum_dicek' && state.pendingReview) ||
                (verificationFilter.value === 'perbaikan' && state.correction) ||
                (verificationFilter.value === 'catatan' && state.specialNote);
            const paymentStatus = String(row.statusPembayaran || '').trim();
            const matchesPayment = !paymentFilter.value ||
                (paymentFilter.value === '__empty__'
                    ? !paymentStatus
                    : normalizeText(paymentStatus) === normalizeText(paymentFilter.value));
            return matchesText && matchesRegion && matchesCollection && matchesVerification && matchesPayment;
        });
        return data.toSorted ? data.toSorted(compareRows) : [...data].sort(compareRows);
    });
    function compareRows(a, b) {
        const left = a[sortKey.value] ?? '';
        const right = b[sortKey.value] ?? '';
        const compared = sortKey.value === 'no' ?
            (Number(left) || 0) - (Number(right) || 0) :
            String(left).localeCompare(String(right), 'id', {
                numeric: true,
                sensitivity: 'base'
            });
        return sortAscending.value ? compared : -compared;
    }
    const teacherGroups = computed(() => {
        const groups = new Map();
        filteredData.value.forEach(row => {
            const key = normalizeText(row.nama) || `${row.workflow}:${row.barisAsli}`;
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(row);
        });
        return [...groups.values()]
            .map(rows => rows.sort((a, b) => a.workflow.localeCompare(b.workflow)))
            .sort((a, b) => compareRows(a[0], b[0]));
    });
    const pageCount = computed(() => Math.max(1, Math.ceil(
        (props.combined ? teacherGroups.value.length : filteredData.value.length) / pageSize
    )));
    const pageData = computed(() => props.combined ?
        teacherGroups.value.slice((page.value - 1) * pageSize, page.value * pageSize).flat() :
        filteredData.value.slice((page.value - 1) * pageSize, page.value * pageSize));
    const pageTeacherGroups = computed(() => props.combined ?
        teacherGroups.value.slice((page.value - 1) * pageSize, page.value * pageSize) :
        pageData.value.map(row => [row]));
    const filteredPdfs = computed(() => {
        const keyword = pdfQuery.value.trim().toLocaleLowerCase('id');
        return pdfList.value.filter(item => !keyword || String(item.nama || '').toLocaleLowerCase('id').includes(keyword));
    });
    const pdfPageCount = computed(() => Math.max(1, Math.ceil(filteredPdfs.value.length / pageSize)));
    const pdfPageData = computed(() => filteredPdfs.value.slice((pdfPage.value - 1) * pageSize, pdfPage.value * pageSize));
    function errorText(error) {
        return portalApi.showApiError(error);
    }
    async function loadData(showSpinner = true) {
        if (showSpinner) loading.value = true;
        errorMessage.value = '';
        try {
            const [sources, paymentData] = await Promise.all([
                Promise.all(dataWorkflows.value.map(async source => {
                    try {
                        const [rows, pdfs] = await Promise.all([
                            portalApi.adminCall('ambilDataAntreanAdmin', [], source.workflow),
                            portalApi.adminCall('ambilDaftarPDF', [], source.workflow)
                        ]);
                        if (!Array.isArray(rows) || !Array.isArray(pdfs)) throw new Error('api_invalid_response');
                        return { ...source, rows, pdfs };
                    } catch (error) {
                        return { ...source, error };
                    }
                })),
                isSpkk.value ? Promise.resolve({ statuses: [] }) : portalApi.getAdminPaymentStatuses()
            ]);
            if (!Array.isArray(paymentData?.statuses) ||
                !paymentData.statuses.every(item => typeof item?.name === 'string' && typeof item?.status === 'string')) {
                throw new Error('api_invalid_response');
            }
            const loadedSources = sources.filter(source => !source.error);
            if (!loadedSources.length) throw sources[0]?.error || new Error('api_invalid_response');

            const paymentStatusByName = new Map();
            paymentData.statuses.forEach(item => {
                const name = normalizeText(item.name);
                if (name && (!paymentStatusByName.has(name) || item.status)) {
                    paymentStatusByName.set(name, item.status);
                }
            });

            let rows = loadedSources.flatMap(source => source.rows.map(row => ({
                ...row,
                workflow: source.workflow,
                periode: source.period,
                statusPembayaran: paymentStatusByName.get(normalizeText(row.nama)) || ''
            })));
            if (props.combined) {
                const teachers = new Map();
                rows.forEach(row => {
                    const key = normalizeText(row.nama) || `${row.workflow}:${row.barisAsli || row.no}`;
                    if (!teachers.has(key)) teachers.set(key, []);
                    teachers.get(key).push(row);
                });
                rows = [...teachers.values()].flatMap((teacherRows, index) =>
                    teacherRows
                        .sort((a, b) => a.workflow.localeCompare(b.workflow))
                        .map(row => ({
                            ...row,
                            no: index + 1
                        }))
                );
            }

            availableWorkflows.value = loadedSources.map(source => source.workflow);
            pdfList.value = loadedSources.flatMap(source => source.pdfs.map(pdf => ({
                ...pdf,
                workflow: source.workflow,
                periode: source.period
            })));
            allData.value = rows;
            const failedSources = sources.filter(source => source.error);
            if (failedSources.length) {
                errorMessage.value = failedSources.map(source =>
                    `Data periode ${source.period} tidak dapat dimuat: ${errorText(source.error)}`
                ).join(' ');
            }
            canLoad.value = true;
            if (page.value > pageCount.value) page.value = pageCount.value;
        } catch (error) {
            errorMessage.value = errorText(error);
            canLoad.value = false;
            availableWorkflows.value = [];
        } finally {
            loading.value = false;
        }
    }
    async function startWorkflow(workflow) {
        activeWorkflow = workflow;
        loading.value = true;
        errorMessage.value = '';
        canLoad.value = false;
        try {
            await portalApi.initializeAdmin(workflow);
        } catch (error) {
            loading.value = false;
            errorMessage.value = errorText(error);
        }
    }
    function onAdminReady(event) {
        if (!activeWorkflow || !event.detail?.email) return;
        canLoad.value = true;
        void loadData();
    }
    function sortBy(key) {
        if (sortKey.value === key) sortAscending.value = !sortAscending.value;
        else {
            sortKey.value = key;
            sortAscending.value = true;
        }
    }
    function statusBadge(value) {
        const status = String(value || '').toLowerCase();
        if (status.includes('belum')) return 'badge bg-danger-subtle text-danger-emphasis border border-danger-subtle';
        if (status.includes('sudah') || status.includes('lengkap')) return 'badge bg-success-subtle text-success-emphasis border border-success-subtle';
        return 'badge bg-light text-secondary border';
    }
    function reviewStatusLabel(row) {
        const status = String(row.perbaikan || '');
        const normalizedStatus = status.trim().toLowerCase();
        return !normalizedStatus || normalizedStatus === 'belum dicek' ? 'Belum diverifikasi' : status;
    }
    function reviewStatusLines(row) {
        return reviewStatusLabel(row)
            .replace(/\\r\\n|\\n|\\r/g, '\n')
            .split(/\r\n|\r|\n/);
    }
    function mergedFieldValue(rows, field) {
        const values = rows.map(row => String(row[field] || '').trim() || '—');
        if (new Set(values).size === 1) return values[0];
        return rows.map((row, index) => `${row.periode}: ${values[index]}`).join(' / ');
    }
    function reviewBadge(row) {
        const state = stateOf(row);
        if (state.specialNote) return 'badge bg-primary-subtle text-primary-emphasis border border-primary-subtle text-wrap';
        if (state.correction) return 'badge bg-warning-subtle text-dark border border-warning-subtle text-wrap';
        if (state.complete) return 'badge bg-success-subtle text-success-emphasis border border-success-subtle';
        if (state.printed) return 'badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle';
        return 'badge bg-light text-secondary border';
    }
    function safeDriveUrl(value) {
        const trimmed = String(value || '').trim();
        return /^https:\/\/(?:drive|docs)\.google\.com\//i.test(trimmed) ? trimmed : '';
    }
    function uploadLinks(row) {
        return [
            ['Dokumen SKAM', row.linkSKAM],
            ['Laporan Kinerja', row.linkLapkin],
            ['Daftar Hadir', row.linkPresensi],
            ['Berkas', row.linkBerkas]
        ].flatMap(([label, value]) => String(value || '').split(',').map(url => ({
            label,
            url: safeDriveUrl(url)
        })).filter(item => item.url));
    }
    const activeTabLabel = computed(() => previewTabs.find(tab => tab.key === activeTab.value)?.title || '');
    const previewLink = computed(() => {
        const row = editing.value;
        if (!row) return '';
        const source = isBerjalan.value ?
            row[previewTabs.find(tab => tab.key === activeTab.value)?.field] :
            row.linkBerkas || row.linkSKAM;
        const first = String(source || '').split(',')[0].trim();
        const id = safeDriveUrl(first).match(/(?:id=|\/d\/)([a-zA-Z0-9_-]+)/)?.[1];
        return id ? `https://drive.google.com/file/d/${id}/preview` : '';
    });
    function resizeStatus() {
        const input = statusInput.value;
        if (!input) return;
        input.style.height = 'auto';
        input.style.height = `${input.scrollHeight + 2}px`;
    }
    function applyTemplate(text) {
        editStatus.value = text;
        void nextTick(resizeStatus);
    }
    function clearChecklist() {
        if (!isBerjalan.value) checkedDocuments.value = [];
        else checkedMonths.value = { ...checkedMonths.value,
            [activeTab.value]: []
        };
    }
    function selectedList(value) {
        return String(value || '').split(',').map(item => item.trim()).filter(Boolean);
    }
    function editRow(row) {
        if (!Number(row.barisAsli)) {
            errorMessage.value = `Belum ada data pengumpulan untuk ${isSpkk.value ? 'tenaga kependidikan' : 'guru'} ini. Status belum dapat disimpan.`;
            return;
        }
        errorMessage.value = '';
        activeTab.value = 'skam';
        editing.value = row;
        editStatus.value = row.perbaikan === 'Belum dicek' ? '' : String(row.perbaikan || '');
        const savedDocuments = normalizeText(row.berkas);
        checkedDocuments.value = checklistDocuments.value
            .filter(document => savedDocuments.includes(normalizeText(document.label)))
            .map(document => document.label);
        checkedMonths.value = {
            skam: selectedList(row.skamBulan),
            lapkin: selectedList(row.lapkinBulan),
            hadir: selectedList(row.hadirBulan)
        };
        void nextTick(resizeStatus);
    }
    function toggleDocument(label) {
        checkedDocuments.value = checkedDocuments.value.includes(label) ?
            checkedDocuments.value.filter(item => item !== label) :
            [...checkedDocuments.value, label];
    }
    function toggleMonth(type, month) {
        const current = checkedMonths.value[type];
        checkedMonths.value = {
            ...checkedMonths.value,
            [type]: current.includes(month) ? current.filter(item => item !== month) : [...current, month]
        };
    }
    function setChecklistStatus() {
        if (!isBerjalan.value) {
            editStatus.value = checklistDocuments.value.every(item => checkedDocuments.value.includes(item.label)) ?
                'Lengkap' :
                `Perbaikan, melengkapi:\n${checklistDocuments.value.filter(item => !checkedDocuments.value.includes(item.label)).map((item, index) => `${index + 1}. ${item.short}`).join('\n')}`;
            void nextTick(resizeStatus);
            return;
        }
        const labels = {
            skam: 'SKAM',
            lapkin: 'Laporan Kinerja',
            hadir: 'Daftar Hadir'
        };
        const first = months.value[0];
        const last = months.value[months.value.length - 1];
        const notes = ['skam', 'lapkin', 'hadir'].flatMap(type => {
            const missing = months.value.filter(month => !checkedMonths.value[type].includes(month));
            if (!missing.length) return [];
            const note = missing.length === months.value.length ?
                `- Berkas ${labels[type]} belum lengkap dari ${first} s.d. ${last}` :
                `- Berkas ${labels[type]} belum lengkap untuk bulan: ${missing.join(', ')}`;
            return [type === 'hadir' ? note : `${note} (disahkan pertanggal di akhir bulan berjalan atau awal bulan berikutnya)`];
        });
        editStatus.value = notes.length ? `Perbaikan:\n${notes.join('\n')}` : 'Lengkap';
        void nextTick(resizeStatus);
    }
    async function saveVerification() {
        if (!editing.value || saving.value) return;
        const editedRow = editing.value;
        const statusToSave = editStatus.value;
        const isRunningWorkflow = editedRow.workflow.startsWith('berjalan');
        const documentsToSave = checkedDocuments.value.join(', ');
        const monthsToSave = {
            skam: checkedMonths.value.skam.join(', '),
            lapkin: checkedMonths.value.lapkin.join(', '),
            hadir: checkedMonths.value.hadir.join(', ')
        };
        saving.value = true;
        errorMessage.value = '';
        try {
            let response;
            if (isRunningWorkflow) {
                response = await portalApi.adminCall('simpanStatusVerval', [
                    Number(editedRow.barisAsli),
                    statusToSave,
                    monthsToSave.skam,
                    monthsToSave.lapkin,
                    monthsToSave.hadir
                ], editedRow.workflow);
            } else {
                response = await portalApi.adminCall('simpanStatusVerval', [
                    Number(editedRow.barisAsli),
                    statusToSave,
                    documentsToSave
                ], editedRow.workflow);
            }
            if (response !== 'Berhasil') throw new Error(`Status tidak tersimpan: ${String(response || 'respons kosong dari server')}`);
            allData.value = allData.value.map(row => {
                if (row.workflow !== editedRow.workflow ||
                    Number(row.barisAsli) !== Number(editedRow.barisAsli)) return row;
                return {
                    ...row,
                    perbaikan: statusToSave,
                    ...(isRunningWorkflow ? {
                        skamBulan: monthsToSave.skam,
                        lapkinBulan: monthsToSave.lapkin,
                        hadirBulan: monthsToSave.hadir
                    } : {
                        berkas: documentsToSave
                    })
                };
            });
            editing.value = null;
        } catch (error) {
            errorMessage.value = error.message.startsWith('Status tidak tersimpan:') ?
                error.message :
                errorText(error);
        } finally {
            saving.value = false;
        }
    }
    async function processAllPdfs() {
        if (processing.value) {
            stopRequested.value = true;
            processMessage.value = 'Menghentikan proses setelah berkas yang sedang dikerjakan selesai...';
            return;
        }
        processing.value = true;
        stopRequested.value = false;
        processMessage.value = 'Memeriksa antrean...';
        try {
            const initializations = await Promise.all(availableWorkflows.value.map(async workflow => {
                const init = await portalApi.adminCall('inisialisasiCetakBatch', [], workflow);
                if (init?.error) throw new Error(String(init.error));
                if (!Number.isInteger(init?.total) || !Array.isArray(init?.barisTarget) ||
                    init.total !== init.barisTarget.length ||
                    !init.barisTarget.every(rowNumber => Number.isInteger(Number(rowNumber)) && Number(rowNumber) >= 2) ||
                    (init.total > 0 && (typeof init.subfolderId !== 'string' || !init.subfolderId))) {
                    throw new Error('api_invalid_response');
                }
                return { workflow, init };
            }));
            const targets = initializations.flatMap(({ workflow, init }) =>
                init.barisTarget.map(rowNumber => ({
                    workflow,
                    rowNumber: Number(rowNumber),
                    subfolderId: init.subfolderId
                }))
            );
            if (!targets.length) {
                processMessage.value = 'Tidak ada data siap proses.';
                return;
            }
            let success = 0;
            const failures = [];
            for (const target of targets) {
                if (stopRequested.value) break;
                processMessage.value = `Membuat PDF... ${success + failures.length}/${targets.length} selesai.`;
                const result = await portalApi.adminCall(
                    'prosesSatuBarisPDFWeb',
                    [target.rowNumber, target.subfolderId],
                    target.workflow
                );
                if (result?.success && result.fileInfo) {
                    success++;
                    const source = dataWorkflows.value.find(item => item.workflow === target.workflow);
                    pdfList.value.unshift({
                        ...result.fileInfo,
                        workflow: target.workflow,
                        periode: source?.period || ''
                    });
                    const matched = allData.value.find(row =>
                        row.workflow === target.workflow && Number(row.barisAsli) === target.rowNumber
                    );
                    if (matched) matched.statusPrint = 'Sudah Print';
                } else {
                    failures.push(String(result?.message || `Baris ${target.rowNumber} gagal diproses.`));
                }
            }
            processMessage.value = stopRequested.value ?
                `Proses dihentikan. ${success} PDF berhasil dibuat${failures.length ? `, ${failures.length} gagal: ${failures[0]}` : ''}.` :
                `Selesai. ${success} PDF berhasil dibuat${failures.length ? `, ${failures.length} gagal: ${failures[0]}` : ''}.`;
            await loadData(false);
        } catch (error) {
            processMessage.value = `Gagal membuat PDF: ${errorText(error)}`;
        } finally {
            processing.value = false;
            stopRequested.value = false;
        }
    }
    function csvCell(value) {
        let text = String(value ?? '');
        if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) text = `'${text}`;
        return `"${text.replace(/"/g, '""')}"`;
    }
    function exportCsv() {
        const headers = [
            'No',
            ...(props.combined ? ['Periode'] : []),
            isSpkk.value ? 'Nama Tenaga Kependidikan' : 'Nama Guru',
            'Kab/Kota',
            'Satminkal / Sekolah',
            'Keterangan',
            'Status Verval',
            'Status Cetak',
            ...(!isSpkk.value ? ['Status Pembayaran'] : [])
        ];
        const exportData = props.combined ? teacherGroups.value.flat() : filteredData.value;
        const rows = exportData.map(row => [
            row.no,
            ...(props.combined ? [row.periode] : []),
            row.nama,
            row.kabkota,
            row.satminkal,
            row.keterangan,
            reviewStatusLabel(row),
            row.statusPrint,
            ...(!isSpkk.value ? [row.statusPembayaran] : [])
        ]);
        const csv = `\uFEFF${[headers, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n')}`;
        const blob = new Blob([csv], {
            type: 'text/csv;charset=utf-8'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${props.combined ? `${isBerjalan.value ? 'berjalan' : 'ajuan'}${isSpkk.value ? '-spkk' : ''}` : props.workflow}-rekap.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }
    watch([query, regionFilter, collectionFilter, verificationFilter, paymentFilter], () => {
        page.value = 1;
    });
    watch(pdfQuery, () => {
        pdfPage.value = 1;
    });
    watch(() => props.workflow, workflow => {
        if (mounted && workflow !== activeWorkflow) void startWorkflow(workflow);
    });
    onMounted(() => {
        mounted = true;
        window.addEventListener('portal-admin-ready', onAdminReady);
        refreshTimer = window.setInterval(() => {
            if (!document.hidden && canLoad.value && !loading.value && !saving.value && !processing.value) void loadData(false);
        }, 60000);
        void startWorkflow(props.workflow);
    });
    onUnmounted(() => {
        mounted = false;
        window.removeEventListener('portal-admin-ready', onAdminReady);
        window.clearInterval(refreshTimer);
        portalApi.disposeAdmin();
    });
</script>

<template>
    <div class="admin-view">
        <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-8">
            <div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <p class="mb-1 text-xs font-bold uppercase tracking-wide text-blue-700">Administrasi {{ period }}</p>
                    <h2 class="mb-1 text-2xl font-bold text-gray-900">{{ title }}</h2>
                    <p class="mb-0 text-sm text-gray-600">Kelola status, verifikasi dokumen, dan pembuatan PDF.</p>
                </div>
                <RouterLink to="/" class="btn btn-outline-primary d-inline-flex align-items-center gap-2 rounded-pill px-4 py-2 fw-semibold align-self-start">
                    <span aria-hidden="true">←</span>Kembali
                </RouterLink>
            </div>
            <div v-if="errorMessage" class="alert alert-danger mb-4" role="alert">{{ errorMessage }}</div>
            <div v-if="combined" class="mb-5 flex flex-col gap-4">
                <section v-for="period in summaryByPeriod" :key="period.workflow" class="rounded-xl border border-gray-200 bg-white p-4">
                    <h3 class="mb-3 text-sm font-bold uppercase tracking-wide text-gray-700">{{ period.period }}</h3>
                    <div class="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-5">
                        <div v-for="card in summaryCards" :key="card.key" class="rounded-xl border p-3" :class="card.cardClass">
                            <p class="mb-1 text-xs font-bold uppercase" :class="card.textClass">{{ card.label }}</p>
                            <p class="mb-0 text-2xl font-bold" :class="card.textClass">{{ period.available ? period.summary[card.key] : '—' }}</p>
                        </div>
                    </div>
                </section>
            </div>
            <div v-else class="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div class="rounded-xl border border-green-200 bg-green-50 p-3">
                    <p class="mb-1 text-xs font-bold uppercase text-green-800">Sudah mengumpulkan</p>
                    <p class="mb-0 text-2xl font-bold text-green-800">{{ summary.submitted }}</p>
                </div>
                <div class="rounded-xl border border-red-200 bg-red-50 p-3">
                    <p class="mb-1 text-xs font-bold uppercase text-red-800">Belum mengumpulkan</p>
                    <p class="mb-0 text-2xl font-bold text-red-800">{{ summary.pending }}</p>
                </div>
                <div class="rounded-xl border border-yellow-200 bg-yellow-50 p-3">
                    <p class="mb-1 text-xs font-bold uppercase text-yellow-900">Perbaikan / catatan</p>
                    <p class="mb-0 text-2xl font-bold text-yellow-900">{{ summary.correction }}</p>
                </div>
                <div class="rounded-xl border border-blue-200 bg-blue-50 p-3">
                    <p class="mb-1 text-xs font-bold uppercase text-blue-800">Belum diverifikasi</p>
                    <p class="mb-0 text-2xl font-bold text-blue-800">{{ summary.review }}</p>
                </div>
                <div class="rounded-xl border border-purple-200 bg-purple-50 p-3">
                    <p class="mb-1 text-xs font-bold uppercase text-purple-800">Siap cetak PDF</p>
                    <p class="mb-0 text-2xl font-bold text-purple-800">{{ summary.ready }}</p>
                </div>
            </div>
            <section class="mb-7">
                <div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 class="mb-1 text-lg font-bold text-gray-900">Antrean Pengumpulan</h3>
                        <p class="mb-0 text-xs text-gray-500">{{ filteredData.length }} data ditampilkan</p>
                    </div>
                    <button class="btn btn-outline-success d-inline-flex align-items-center gap-2 align-self-start" type="button" @click="exportCsv"><i class="fa-solid fa-file-csv"></i>Ekspor CSV (Excel)</button>
                </div>
                <div class="filter-controls mb-3">
                    <input v-model="query" class="form-control" type="search" placeholder="Cari nama, daerah, atau sekolah..." aria-label="Cari antrean">
                    <select v-model="regionFilter" class="form-select" aria-label="Filter Kab/Kota">
                        <option value="">Semua Kab/Kota</option>
                        <option v-for="kabKota in kabKotaOptions" :key="kabKota" :value="kabKota">{{ kabKota }}</option>
                    </select>
                    <select v-model="collectionFilter" class="form-select" aria-label="Filter keterangan pengumpulan">
                        <option value="">Semua keterangan</option>
                        <option value="sudah">Sudah mengumpulkan</option>
                        <option value="belum">Belum mengumpulkan</option>
                    </select>
                    <select v-model="verificationFilter" class="form-select" aria-label="Filter status verval">
                        <option value="">Semua status verval</option>
                        <option value="lengkap">Lengkap</option>
                        <option value="belum_dicek">Belum diverifikasi</option>
                        <option value="perbaikan">Perbaikan</option>
                        <option value="catatan">Catatan Khusus</option>
                    </select>
                    <select v-if="!isSpkk" v-model="paymentFilter" class="form-select" aria-label="Filter status pembayaran">
                        <option value="">Semua status pembayaran</option>
                        <option v-for="status in paymentStatusOptions" :key="status" :value="status">{{ status }}</option>
                        <option v-if="hasMissingPaymentStatus" value="__empty__">Belum diisi</option>
                    </select>
                </div>
                <div v-if="loading" class="py-8 text-center text-sm text-gray-600"><span class="spinner-border spinner-border-sm me-2" role="status"></span>Memuat data admin...</div>
                <div v-else-if="combined" class="admin-queue-cards space-y-3">
                    <article v-for="teacherRows in pageTeacherGroups" :key="`card-${teacherRows[0].nama}`" class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-start justify-between gap-2">
                            <h4 class="mb-0 text-base font-semibold text-gray-900">{{ teacherRows[0].nama }}</h4>
                            <span class="text-xs text-gray-500">#{{ teacherRows[0].no }}</span>
                        </div>
                        <dl class="mb-3 space-y-1 text-sm">
                            <div class="flex gap-2"><dt class="w-32 shrink-0 text-gray-500">Kab/Kota</dt>
                                <dd class="mb-0 text-gray-800">{{ mergedFieldValue(teacherRows, 'kabkota') }}</dd>
                            </div>
                            <div class="flex gap-2"><dt class="w-32 shrink-0 text-gray-500">Satminkal</dt>
                                <dd class="mb-0 text-gray-800">{{ mergedFieldValue(teacherRows, 'satminkal') }}</dd>
                            </div>
                            <div class="flex gap-2"><dt class="w-32 shrink-0 text-gray-500">Cetak</dt>
                                <dd class="mb-0 text-gray-800">{{ mergedFieldValue(teacherRows, 'statusPrint') }}</dd>
                            </div>
                            <div v-if="!isSpkk" class="flex gap-2"><dt class="w-32 shrink-0 text-gray-500">Pembayaran</dt>
                                <dd class="mb-0 text-gray-800">{{ mergedFieldValue(teacherRows, 'statusPembayaran') }}</dd>
                            </div>
                        </dl>
                        <div v-for="row in teacherRows" :key="`period-${row.workflow}-${row.barisAsli}`" class="border-t border-gray-100 py-3 last:pb-0">
                            <div class="admin-card-action-row">
                                <div class="admin-card-action-info">
                                    <p class="mb-2 text-sm font-semibold text-gray-700">{{ row.periode }}</p>
                                    <div class="mb-3 flex flex-wrap gap-2">
                                        <span :class="statusBadge(row.keterangan)">{{ row.keterangan || 'Belum Mengumpulkan' }}</span>
                                        <span :class="[reviewBadge(row), 'text-start', 'review-status-label']"><template v-for="(line, index) in reviewStatusLines(row)" :key="index"><br v-if="index">{{ line }}</template></span>
                                    </div>
                                </div>
                                <div class="admin-card-action">
                                    <button class="btn btn-sm btn-primary admin-verification-button" :disabled="!Number(row.barisAsli)" @click="editRow(row)">Verval</button>
                                </div>
                            </div>
                        </div>
                    </article>
                    <p v-if="!pageData.length" class="rounded-xl border border-gray-200 py-5 text-center text-sm text-gray-500">Tidak ada data yang sesuai filter.</p>
                </div>
                <div v-else class="admin-queue-cards space-y-3">
                    <article v-for="row in pageData" :key="`card-${row.workflow}-${row.barisAsli}-${row.no}-${row.nama}`" class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div class="mb-2 flex items-start justify-between gap-2">
                            <h4 class="mb-0 text-base font-semibold text-gray-900">{{ row.nama }}</h4>
                            <span class="text-xs text-gray-500">#{{ row.no }}</span>
                        </div>
                        <dl class="mb-3 space-y-1 text-sm">
                            <div class="flex gap-2"><dt class="w-20 shrink-0 text-gray-500">Kab/Kota</dt>
                                <dd class="mb-0 text-gray-800">{{ row.kabkota }}</dd>
                            </div>
                            <div class="flex gap-2"><dt class="w-20 shrink-0 text-gray-500">Satminkal</dt>
                                <dd class="mb-0 text-gray-800">{{ row.satminkal }}</dd>
                            </div>
                            <div class="flex gap-2"><dt class="w-20 shrink-0 text-gray-500">Cetak</dt>
                                <dd class="mb-0 text-gray-800">{{ row.statusPrint || '—' }}</dd>
                            </div>
                            <div v-if="!isSpkk" class="flex gap-2"><dt class="w-32 shrink-0 text-gray-500">Pembayaran</dt>
                                <dd class="mb-0 text-gray-800">{{ row.statusPembayaran || '—' }}</dd>
                            </div>
                        </dl>
                        <div class="admin-card-action-row">
                            <div class="admin-card-action-info">
                                <div class="mb-3 flex flex-wrap gap-2">
                                    <span :class="statusBadge(row.keterangan)">{{ row.keterangan || 'Belum Mengumpulkan' }}</span>
                                    <span :class="[reviewBadge(row), 'text-start', 'review-status-label']"><template v-for="(line, index) in reviewStatusLines(row)" :key="index"><br v-if="index">{{ line }}</template></span>
                                </div>
                            </div>
                            <div class="admin-card-action">
                                <button class="btn btn-sm btn-primary admin-verification-button" :disabled="!Number(row.barisAsli)" @click="editRow(row)">Verval</button>
                            </div>
                        </div>
                    </article>
                    <p v-if="!pageData.length" class="rounded-xl border border-gray-200 py-5 text-center text-sm text-gray-500">Tidak ada data yang sesuai filter.</p>
                </div>
                <div v-if="!loading" class="admin-queue-table table-responsive overflow-x-auto rounded-xl border border-gray-200">
                    <table class="admin-queue-data-table table table-hover mb-0 align-middle">
                        <thead class="table-light">
                            <tr>
                                <th><button class="sort-button" @click="sortBy('no')">No <span>{{ sortKey === 'no' ? (sortAscending ? '▲' : '▼') : '↕' }}</span></button></th>
                                <th><button class="sort-button" @click="sortBy('nama')">Nama {{ isSpkk ? 'Tenaga Kependidikan' : 'Guru' }} <span>{{ sortKey === 'nama' ? (sortAscending ? '▲' : '▼') : '↕' }}</span></button></th>
                                <th><button class="sort-button" @click="sortBy('kabkota')">Kab/Kota <span>{{ sortKey === 'kabkota' ? (sortAscending ? '▲' : '▼') : '↕' }}</span></button></th>
                                <th class="admin-col-school">Satminkal / Sekolah</th>
                                <th>Cetak</th>
                                <th v-if="!isSpkk">Status Pembayaran</th>
                                <th v-if="combined">Periode</th>
                                <th class="admin-col-collection">Keterangan</th>
                                <th>Verval</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-if="combined">
                                <template v-for="teacherRows in pageTeacherGroups" :key="`${teacherRows[0].workflow}-${teacherRows[0].nama}`">
                                    <tr v-for="(row, rowIndex) in teacherRows" :key="`${row.workflow}-${row.barisAsli}-${row.nama}`">
                                        <template v-if="rowIndex === 0">
                                            <td :rowspan="teacherRows.length">{{ teacherRows[0].no }}</td>
                                            <td :rowspan="teacherRows.length" class="min-w-48 fw-semibold">{{ teacherRows[0].nama }}</td>
                                            <td :rowspan="teacherRows.length">{{ mergedFieldValue(teacherRows, 'kabkota') }}</td>
                                            <td :rowspan="teacherRows.length" class="admin-col-school min-w-48">{{ mergedFieldValue(teacherRows, 'satminkal') }}</td>
                                            <td :rowspan="teacherRows.length">{{ mergedFieldValue(teacherRows, 'statusPrint') }}</td>
                                            <td v-if="!isSpkk" :rowspan="teacherRows.length">{{ mergedFieldValue(teacherRows, 'statusPembayaran') }}</td>
                                        </template>
                                        <td>{{ row.periode }}</td>
                                        <td class="admin-col-collection"><span :class="[statusBadge(row.keterangan), 'text-wrap']">{{ row.keterangan || 'Belum Mengumpulkan' }}</span></td>
                                        <td><span :class="[reviewBadge(row), 'text-start', 'review-status-label']"><template v-for="(line, index) in reviewStatusLines(row)" :key="index"><br v-if="index">{{ line }}</template></span></td>
                                        <td><button class="btn btn-sm btn-primary text-nowrap" :disabled="!Number(row.barisAsli)" @click="editRow(row)">Verval</button></td>
                                    </tr>
                                </template>
                            </template>
                            <template v-else>
                                <tr v-for="row in pageData" :key="`${row.workflow}-${row.barisAsli}-${row.no}-${row.nama}`">
                                    <td>{{ row.no }}</td>
                                    <td class="min-w-48 fw-semibold">{{ row.nama }}</td>
                                    <td>{{ row.kabkota }}</td>
                                    <td class="admin-col-school min-w-48">{{ row.satminkal }}</td>
                                    <td>{{ row.statusPrint || '—' }}</td>
                                    <td v-if="!isSpkk">{{ row.statusPembayaran || '—' }}</td>
                                    <td class="admin-col-collection"><span :class="[statusBadge(row.keterangan), 'text-wrap']">{{ row.keterangan || 'Belum Mengumpulkan' }}</span></td>
                                    <td><span :class="[reviewBadge(row), 'text-start', 'review-status-label']"><template v-for="(line, index) in reviewStatusLines(row)" :key="index"><br v-if="index">{{ line }}</template></span></td>
                                    <td><button class="btn btn-sm btn-primary text-nowrap" :disabled="!Number(row.barisAsli)" @click="editRow(row)">Verval</button></td>
                                </tr>
                            </template>
                            <tr v-if="!pageData.length">
                                <td :colspan="(combined ? 10 : 9) - (isSpkk ? 1 : 0)" class="py-5 text-center text-sm text-gray-500">Tidak ada data yang sesuai filter.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div v-if="!loading && pageData.length" class="mt-3 flex items-center justify-between gap-3">
                    <button class="btn btn-outline-secondary btn-sm" :disabled="page === 1" @click="page--">← Sebelumnya</button>
                    <span class="text-sm text-gray-600">Halaman {{ page }} dari {{ pageCount }}</span>
                    <button class="btn btn-outline-secondary btn-sm" :disabled="page === pageCount" @click="page++">Selanjutnya →</button>
                </div>
            </section>
            <section class="border-t border-gray-200 pt-6">
                <div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 class="mb-1 text-lg font-bold text-gray-900">Riwayat PDF</h3>
                        <p class="mb-0 text-xs text-gray-500">{{ pdfList.length }} berkas tersimpan di Drive</p>
                    </div>
                    <button class="btn d-inline-flex align-items-center gap-2" :class="processing ? 'btn-danger' : 'btn-success'" type="button" :disabled="loading || !availableWorkflows.length" :aria-busy="processing" @click="processAllPdfs">
              <i class="fa-solid" :class="processing ? 'fa-stop' : 'fa-print'"></i>{{ processing ? 'Hentikan Proses' : 'Cetak PDF Lengkap' }}
            </button>
                </div>
                <p v-if="processMessage" class="mb-3 text-sm" :class="processMessage.startsWith('Gagal') ? 'text-red-700' : 'text-gray-600'" role="status" aria-live="polite">{{ processMessage }}</p>
                <div class="mb-3 flex flex-col gap-2 sm:flex-row">
                    <input v-model="pdfQuery" type="search" class="form-control form-control-sm sm:max-w-sm" placeholder="Cari nama di riwayat PDF..." aria-label="Cari PDF">
                </div>
                <div v-if="pdfList.length" class="table-responsive overflow-hidden rounded-xl border border-gray-200">
                    <table class="table table-hover mb-0 align-middle">
                        <thead class="table-light">
                            <tr>
                                <th>Nama Berkas</th>
                                <th>Waktu</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(pdf, index) in pdfPageData" :key="`${pdf.url}-${index}`">
                                <td class="fw-semibold">{{ pdf.nama }}<span v-if="combined && pdf.periode" class="ms-2 text-xs text-gray-500">({{ pdf.periode }})</span></td>
                                <td>{{ pdf.waktuFormat || '—' }}</td>
                                <td><a v-if="safeDriveUrl(pdf.url)" class="btn btn-sm btn-outline-primary" :href="safeDriveUrl(pdf.url)" target="_blank" rel="noopener noreferrer">Buka PDF</a><span v-else class="text-sm text-gray-500">Tautan tidak tersedia</span></td>
                            </tr>
                            <tr v-if="!pdfPageData.length">
                                <td colspan="3" class="py-4 text-center text-sm text-gray-500">PDF tidak ditemukan.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p v-else-if="!loading" class="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">Belum ada riwayat PDF untuk periode ini.</p>
                <div v-if="pdfPageCount > 1" class="mt-3 flex items-center justify-between gap-3">
                    <button class="btn btn-outline-secondary btn-sm" :disabled="pdfPage === 1" @click="pdfPage--">← Sebelumnya</button>
                    <span class="text-sm text-gray-600">Halaman {{ pdfPage }} dari {{ pdfPageCount }}</span>
                    <button class="btn btn-outline-secondary btn-sm" :disabled="pdfPage === pdfPageCount" @click="pdfPage++">Selanjutnya →</button>
                </div>
            </section>
        </section>
        <div v-if="editing" class="verification-overlay fixed inset-0 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-labelledby="verval-title" @click.self="editing = null">
            <section class="verification-dialog flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                <div class="verification-header flex items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-4 py-2">
                    <div class="min-w-0">
                        <h3 id="verval-title" class="mb-0 truncate text-base font-bold text-gray-900">Verval: {{ editing.nama }}</h3>
                        <p v-if="editing.satminkal" class="mb-0 break-words text-sm text-gray-600">Satminkal: {{ editing.satminkal }}</p>
                    </div>
                    <button class="btn-close" type="button" aria-label="Tutup" @click="editing = null"></button>
                </div>
                <div class="verification-body flex flex-col gap-2 overflow-y-auto px-3 py-2 md:p-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div v-if="isBerjalan" class="flex gap-2 overflow-auto">
                            <button v-for="tab in previewTabs" :key="tab.key" type="button" class="btn btn-sm fw-semibold text-nowrap" :class="activeTab === tab.key ? 'btn-primary shadow-sm' : 'btn-outline-secondary'" @click="activeTab = tab.key">{{ tab.label }}</button>
                        </div>
                        <span v-else class="badge bg-secondary px-3 py-2 fs-8 fw-semibold shadow-sm"><i class="fa-solid fa-file-lines me-1"></i>Pratinjau Berkas</span>
                        <a v-if="previewLink" :href="previewLink" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm fw-semibold preview-open-link">Buka File <i class="fa-solid fa-arrow-up-right-from-square ms-1"></i></a>
                    </div>
                    <div class="preview-frame relative flex w-full items-center justify-center rounded-xl border border-gray-200 bg-gray-50">
                        <iframe v-if="previewLink" :key="previewLink" :src="previewLink" title="Pratinjau berkas" class="h-full w-full rounded-xl border-0"></iframe>
                        <p v-else class="mb-0 text-sm font-semibold text-gray-500">{{ isSpkk ? 'Tenaga kependidikan' : 'Guru' }} belum mengunggah file ini.</p>
                    </div>
                    <div class="rounded-xl border border-gray-200 bg-white p-2 shadow-sm md:p-2">
                        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-bold uppercase tracking-wide text-gray-500"><i class="fa-solid fa-square-check me-1"></i>Daftar Periksa Berkas (Centang yang SESUAI/ADA)</span>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" class="btn btn-sm btn-outline-primary bg-white py-1 px-2 text-dark fw-semibold checklist-action" @click="clearChecklist">Kosongkan Checklist</button>
                                <button type="button" class="btn btn-sm btn-outline-primary bg-white py-1 px-2 text-dark fw-semibold checklist-action" @click="setChecklistStatus"><i class="fa-solid fa-bolt me-1"></i>Auto-Generate Catatan</button>
                            </div>
                        </div>
                        <div v-if="!isBerjalan" class="checklist-list flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                            <label v-for="document in checklistDocuments" :key="document.id" class="m-0 flex cursor-pointer items-center gap-2 rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs font-semibold text-gray-800">
                                <input class="form-check-input m-0" type="checkbox" :checked="checkedDocuments.includes(document.label)" @change="toggleDocument(document.label)">{{ document.short }}
                            </label>
                        </div>
                        <div v-else>
                            <h6 class="mb-3 text-center text-xs font-bold uppercase text-gray-900">Verifikasi Bulan: {{ activeTabLabel }}</h6>
                            <div class="grid grid-cols-3 gap-2 sm:grid-cols-6">
                                <label v-for="month in months" :key="month" class="m-0 flex cursor-pointer items-center gap-2 text-sm">
                                    <input class="form-check-input m-0" type="checkbox" :checked="checkedMonths[activeTab].includes(month)" @change="toggleMonth(activeTab, month)">{{ month }}
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="border-t border-gray-200 bg-gray-50 px-3 pt-1 pb-3 md:px-4">
                    <div class="grid items-end gap-3 lg:grid-cols-12">
                        <div class="lg:col-span-9">
                            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <label for="verval-status" class="mb-0 text-xs font-bold uppercase tracking-wide text-gray-500">Catatan Status</label>
                                <div class="flex flex-wrap gap-2">
                                    <button type="button" class="btn btn-sm btn-outline-success fw-semibold py-1 px-2 status-template" @click="applyTemplate('Lengkap')"><i class="fa-solid fa-check me-1"></i>Set Lengkap</button>
                                    <button type="button" class="btn btn-sm btn-outline-warning fw-semibold py-1 px-2 status-template" @click="applyTemplate('Perbaikan:\n')"><i class="fa-solid fa-pen me-1"></i>Perbaikan</button>
                                    <button type="button" class="btn btn-sm btn-outline-primary fw-semibold py-1 px-2 status-template" @click="applyTemplate('Catatan Khusus:\n')"><i class="fa-solid fa-note-sticky me-1"></i>Catatan Khusus</button>
                                </div>
                            </div>
                            <textarea id="verval-status" ref="statusInput" v-model="editStatus" rows="2" maxlength="2000" class="form-control status-input shadow-sm" placeholder="Ketik catatan perbaikan di sini jika ada kekurangan..." @input="resizeStatus"></textarea>
                        </div>
                        <div class="lg:col-span-3">
                            <button class="btn btn-success fw-bold w-100 shadow-sm save-button" :disabled="saving" @click="saveVerification"><span v-if="saving" class="spinner-border spinner-border-sm me-2"></span><i v-if="!saving" class="fa-solid fa-floppy-disk me-1"></i>{{ saving ? 'Menyimpan...' : 'Simpan Status' }}</button>
                        </div>
                    </div>
                    <p v-if="errorMessage" class="alert alert-danger mb-0 mt-3 py-2 text-sm" role="alert">{{ errorMessage }}</p>
                </div>
            </section>
        </div>
    </div>
</template>
