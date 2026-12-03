<script setup>
  import {
    computed,
    onMounted,
    onUnmounted,
    ref
  } from 'vue';
  import portalApi from '../services/api.js';
  import { regions } from '../config/regions.js';
  const deviceIdStorageKey = 'teacher-search-device-id-v1';
  const teacherMonitorLinks = [{
      label: 'Unggah dan Pantau Ajuan',
      description: 'Unggah dan Pantau berkas Ajuan Januari-Juni dan Juli-Desember 2026.',
      icon: 'fa-file-circle-check',
      url: '/pantau/ajuan.html',
      toast: 'Membuka Pantauan Ajuan...'
    },
    {
      label: 'Unggah dan Pantau Bulan Berjalan',
      description: 'Unggah dan Pantau berkas Bulan Berjalan Januari-Juni dan Juli-Desember 2026.',
      icon: 'fa-calendar-check',
      url: '/pantau/berjalan.html',
      toast: 'Membuka Pantauan Bulan Berjalan...'
    }
  ];
  const spkkCards = [{
      label: 'Unggah dan Pantau Ajuan',
      description: 'Unggah dan pantau berkas Ajuan Tenaga Kependidikan SPKK Januari-Juni dan Juli-Desember.',
      icon: 'fa-file-circle-check',
      url: '/pantau/spkk/ajuan.html'
    },
    {
      label: 'Unggah dan Pantau Bulan Berjalan',
      description: 'Unggah dan pantau berkas Bulan Berjalan Tenaga Kependidikan SPKK Januari-Juni dan Juli-Desember.',
      icon: 'fa-calendar-check',
      url: '/pantau/spkk/berjalan.html'
    }
  ];
  const generalLinks = [{
      href: 'https://docs.google.com/forms/d/e/1FAIpQLSe2fBkoKafX7YyElnvhXQBgu_YlREWowjRsQkqHchUw3kJl8A/viewform?usp=dialog',
    previewUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSe2fBkoKafX7YyElnvhXQBgu_YlREWowjRsQkqHchUw3kJl8A/viewform?embedded=true',
      icon: 'fa-paper-plane',
      label: 'Update Usulan / Usulan Baru',
      toast: 'Membuka Update Usulan...'
    },
    {
    href: 'https://drive.google.com/file/d/1iPF2NQVOBeeeDZDh0y6hLkpGHfTcJZ1V',
    previewUrl: 'https://drive.google.com/file/d/1iPF2NQVOBeeeDZDh0y6hLkpGHfTcJZ1V/preview',
      icon: 'fa-book',
      label: 'Regulasi',
      toast: 'Membuka Regulasi...'
    },
    {
      href: 'https://drive.google.com/drive/folders/1J_nsPqy-HKuSrYjh5U7MAG4WMUkVm40H?usp=drive_link',
    previewUrl: 'https://drive.google.com/embeddedfolderview?id=1J_nsPqy-HKuSrYjh5U7MAG4WMUkVm40H#list',
      icon: 'fa-file',
      label: 'Format',
      toast: 'Membuka Format...'
    },
    {
      href: 'https://drive.google.com/file/d/1gKj-lD36JnEKbkjEPOtKlad000XEeZW8',
    previewUrl: 'https://drive.google.com/file/d/1gKj-lD36JnEKbkjEPOtKlad000XEeZW8/preview',
      icon: 'fa-print',
      label: 'Materi PPT Sosialisasi',
      toast: 'Membuka Materi PPT Sosialisasi...'
    }
  ];
  const query = ref('');
  const region = ref('');
  const captchaToken = ref('');
  const captchaImage = ref('');
  const captchaAnswer = ref('');
  const remaining = ref(null);
  const status = ref('');
  const isError = ref(false);
  const loading = ref(false);
  const isAdmin = ref(false);
  const adminSummary = ref(null);
  const adminSummaryLoading = ref(false);
  const adminSummaryError = ref('');
  const teachers = ref([]);
  const activeGeneralPreview = ref(null);
  const currentPage = ref(1);
  const pageSize = 5;
  const pageCount = computed(() => Math.ceil(teachers.value.length / pageSize));
  const pageTeachers = computed(() => teachers.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize));
  function showToast(message) {
    window.dispatchEvent(new CustomEvent('portal-toast', {
      detail: message
    }));
  }
  function handleGeneralLinkClick(event, link) {
    if (link.previewUrl) {
      event.preventDefault();
      activeGeneralPreview.value = link;
      return;
    }
    showToast(link.toast);
  }
  function handleRegulationKeydown(event) {
    if (event.key === 'Escape' && activeGeneralPreview.value) activeGeneralPreview.value = null;
  }
  function syncAdminSession() {
    try {
      const wasAdmin = isAdmin.value;
      isAdmin.value = Boolean(portalApi.getAdminSession()?.credential);
      if (isAdmin.value) {
        captchaToken.value = '';
        captchaImage.value = '';
        captchaAnswer.value = '';
        remaining.value = null;
        if (!wasAdmin || !adminSummary.value) void loadAdminSummary();
      } else if (wasAdmin) {
        adminSummary.value = null;
        adminSummaryError.value = '';
      }
    } catch (error) {
      isAdmin.value = false;
      isError.value = true;
      status.value = portalApi.showApiError(error);
    }
  }
  function handleSessionChange() {
    syncAdminSession();
  }
  onMounted(() => {
    syncAdminSession();
    window.addEventListener('keydown', handleRegulationKeydown);
    window.addEventListener('portal-admin-ready', handleSessionChange);
    window.addEventListener('portal-session-changed', handleSessionChange);
    window.addEventListener('storage', handleSessionChange);
  });
  onUnmounted(() => {
    window.removeEventListener('keydown', handleRegulationKeydown);
    window.removeEventListener('portal-admin-ready', handleSessionChange);
    window.removeEventListener('portal-session-changed', handleSessionChange);
    window.removeEventListener('storage', handleSessionChange);
  });
  function createDeviceId() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  function getDeviceId() {
    let id;
    try {
      id = window.localStorage.getItem(deviceIdStorageKey);
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id || '')) {
        id = createDeviceId();
        window.localStorage.setItem(deviceIdStorageKey, id);
      }
    } catch {
      throw new Error('device_storage_unavailable');
    }
    return id;
  }
  async function requestSearchApi(params) {
    const url = new URL('/.netlify/functions/portal-api', window.location.origin);
    Object.entries({
      workflow: 'teacherSearch',
      ...params,
      device: getDeviceId()
    }).forEach(([key, value]) => url.searchParams.set(key, value));
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(url, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal
      });
      if (!response.ok) throw new Error('request_failed');
      const data = await response.json();
      if (!data || data.ok !== true) throw new Error(data?.error || 'request_failed');
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('search_timeout');
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
  async function requestAdminSearchApi(action, params, credential) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch('/.netlify/functions/portal-api', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
        },
        body: new URLSearchParams({
          workflow: 'teacherSearch',
          credential,
          action,
          ...params
        }),
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal
      });
      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error('request_failed');
      }
      if (!response.ok || !data || data.ok !== true) {
        throw new Error(data?.error || 'request_failed');
      }
      return data;
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('search_timeout');
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
  async function loadAdminSummary() {
    if (adminSummaryLoading.value) return;
    adminSummaryLoading.value = true;
    adminSummaryError.value = '';
    try {
      const session = portalApi.getAdminSession();
      if (!session?.credential) return;
      const data = await requestAdminSearchApi('admin-summary', {}, session.credential);
      if (!Number.isInteger(data.teacherCount) || data.teacherCount < 0 ||
        !Number.isInteger(data.kabKotaCount) || data.kabKotaCount < 0) {
        throw new Error('request_failed');
      }
      adminSummary.value = {
        teacherCount: data.teacherCount,
        kabKotaCount: data.kabKotaCount
      };
    } catch (error) {
      adminSummaryError.value = describeError(error);
    } finally {
      adminSummaryLoading.value = false;
    }
  }
  function describeError(error) {
    if (error.message === 'search_timeout') return 'Layanan pencarian merespons terlalu lama. Silakan coba lagi.';
    switch (error.message) {
      case 'not_configured':
        return 'Layanan pencarian belum dikonfigurasi.';
      case 'rate_limited':
        return 'Terlalu banyak permintaan. Coba lagi dalam beberapa saat.';
      case 'daily_limit':
        return 'Kuota pencarian hari ini sudah habis (maksimal 3 kali per hari). Coba lagi besok.';
      case 'device_storage_unavailable':
        return 'Pencarian memerlukan penyimpanan browser. Aktifkan penyimpanan situs lalu coba lagi.';
      case 'invalid_query':
        return 'Masukkan nama guru atau pilih Kab/Kota.';
      case 'captcha_failed':
        return 'Jawaban verifikasi salah atau kedaluwarsa. Silakan coba soal baru.';
      case 'forbidden':
        return 'Akun Google admin tidak valid atau tidak memiliki izin untuk pencarian tanpa kuota. Masuk kembali dengan akun admin.';
      case 'auth_verification_failed':
        return 'Verifikasi admin pencarian belum diotorisasi.';
      case 'server_error':
        return 'Pencarian gagal. Silakan coba lagi nanti.';
      case 'upstream_timeout':
        return 'Layanan pencarian merespons terlalu lama. Silakan coba lagi.';
      case 'upstream_unavailable':
        return 'Layanan pencarian tidak dapat dihubungi. Silakan coba lagi nanti.';
      case 'apps_script_runtime_error':
        return 'Layanan pencarian mengalami kesalahan. Silakan coba lagi nanti.';
      case 'bad_request':
        return 'Permintaan pencarian ditolak.';
      case 'invalid_query':
        return 'Masukkan nama guru atau pilih Kab/Kota.';
      case 'request_failed':
        return 'Respons pencarian tidak valid. Silakan coba lagi.';
      case 'not_found':
        return 'Data tidak ditemukan.';
      default:
        return `Data guru gagal dimuat (${/^[a-z0-9_]+$/i.test(error.message) ? error.message : 'network_error'}). Periksa koneksi dan deployment, lalu coba lagi.`;
    }
  }
  function describePublicSearchError(error) {
    switch (error?.message) {
      case 'search_timeout':
        return 'Pencarian merespons terlalu lama. Silakan coba lagi.';
      case 'rate_limited':
        return 'Terlalu banyak permintaan. Coba lagi dalam beberapa saat.';
      case 'daily_limit':
        return 'Kuota pencarian hari ini sudah habis (maksimal 3 kali per hari). Coba lagi besok.';
      case 'device_storage_unavailable':
        return 'Pencarian memerlukan penyimpanan browser. Aktifkan penyimpanan situs lalu coba lagi.';
      case 'invalid_query':
        return 'Masukkan nama penerima atau pilih Kab/Kota.';
      case 'captcha_failed':
        return 'Jawaban verifikasi salah atau kedaluwarsa. Silakan coba soal baru.';
      case 'not_found':
        return 'Data tidak ditemukan.';
      default:
        return 'Pencarian belum dapat dimuat. Silakan coba lagi beberapa saat.';
    }
  }
  async function loadCaptcha() {
    const data = await requestSearchApi({
      action: 'captcha'
    });
    if (typeof data.token !== 'string' || !Number.isInteger(data.remaining) ||
      !String(data.image).startsWith('data:image/svg+xml;base64,')) {
      throw new Error('request_failed');
    }
    captchaToken.value = data.token;
    captchaImage.value = data.image;
    captchaAnswer.value = '';
    remaining.value = data.remaining;
  }
  async function submitSearch() {
    if (loading.value) return;
    const normalizedQuery = query.value.trim().replace(/\s+/g, ' ');
    isError.value = false;
    if (!normalizedQuery && !region.value) {
      isError.value = true;
      status.value = 'Masukkan nama guru atau pilih Kab/Kota.';
      return;
    }
    if (normalizedQuery.length > 100) {
      isError.value = true;
      status.value = 'Nama pencarian maksimal 100 karakter.';
      return;
    }
    loading.value = true;
    let isAdminSearch = false;
    try {
      const session = isAdmin.value ? portalApi.getAdminSession() : null;
      if (session?.credential) {
        isAdminSearch = true;
        status.value = 'Mencari data penerima...';
        const data = await requestAdminSearchApi('admin-search', {
          q: normalizedQuery,
          kab: region.value
        }, session.credential);
        teachers.value = Array.isArray(data.results) ? data.results.map(row => ({
          name: String(row.name || ''),
          satminkal: String(row.satminkal || ''),
          kabKota: String(row.kabKota || '')
        })) : [];
        currentPage.value = 1;
        remaining.value = null;
        if (!teachers.value.length) status.value = 'Data tidak ditemukan.';
        else if (data.truncated) status.value = `${data.total} data ditemukan, menampilkan ${teachers.value.length} pertama. Perjelas nama atau pilih Kab/Kota.`;
        else status.value = `${teachers.value.length} data ditemukan.`;
        return;
      }
      if (!captchaToken.value) {
        teachers.value = [];
        status.value = 'Memuat verifikasi...';
        await loadCaptcha();
        status.value = `Jawab soal verifikasi untuk melanjutkan pencarian. Sisa hari ini: ${remaining.value}.`;
        return;
      }
      const answer = String(captchaAnswer.value).trim();
      if (!answer) {
        isError.value = true;
        status.value = 'Masukkan jawaban verifikasi.';
        return;
      }
      status.value = 'Mencari data penerima...';
      const data = await requestSearchApi({
        action: 'search',
        q: normalizedQuery,
        kab: region.value,
        token: captchaToken.value,
        answer
      });
      captchaToken.value = '';
      captchaImage.value = '';
      captchaAnswer.value = '';
      teachers.value = Array.isArray(data.results) ? data.results.map(row => ({
        name: String(row.name || ''),
        satminkal: String(row.satminkal || ''),
        kabKota: String(row.kabKota || '')
      })) : [];
      currentPage.value = 1;
      remaining.value = data.remaining;
      if (!teachers.value.length) status.value = `Data tidak ditemukan. Sisa pencarian hari ini: ${data.remaining}.`;
      else if (data.truncated) status.value = `${data.total} data ditemukan, menampilkan ${teachers.value.length} pertama. Perjelas nama atau pilih Kab/Kota. Sisa pencarian hari ini: ${data.remaining}.`;
      else status.value = `${teachers.value.length} data ditemukan. Sisa pencarian hari ini: ${data.remaining}.`;
    } catch (error) {
      isError.value = true;
      status.value = isAdminSearch ? describeError(error) : describePublicSearchError(error);
      if (error.message === 'captcha_failed') {
        try {
          await loadCaptcha();
        } catch (captchaError) {
          captchaToken.value = '';
          captchaImage.value = '';
          status.value = `${describePublicSearchError(error)} ${describePublicSearchError(captchaError)}`;
        }
      } else {
        captchaToken.value = '';
        captchaImage.value = '';
      }
    } finally {
      loading.value = false;
    }
  }
  async function refreshCaptcha() {
    loading.value = true;
    try {
      await loadCaptcha();
      status.value = `Jawab soal verifikasi. Sisa hari ini: ${remaining.value}.`;
      isError.value = false;
    } catch (error) {
      isError.value = true;
      status.value = describePublicSearchError(error);
      captchaToken.value = '';
      captchaImage.value = '';
    } finally {
      loading.value = false;
    }
  }
</script>

<template>
  <div class="home-page">
    <section v-if="isAdmin" class="mb-8 rounded-xl border border-blue-200 bg-white p-6 shadow-sm md:p-8" aria-labelledby="admin-summary-heading">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="admin-summary-heading" class="mb-1 text-xl font-bold text-gray-800">Ringkasan Data Insentif</h2>
          <p class="mb-0 text-sm text-gray-500">Jumlah penerima terdaftar dan Kab/Kota yang berpartisipasi.</p>
        </div>
        <button type="button" class="btn-outline rounded-md px-3 py-2 text-sm" :disabled="adminSummaryLoading" @click="loadAdminSummary">
          <i class="fa-solid mr-1.5" :class="adminSummaryLoading ? 'fa-spinner fa-spin' : 'fa-rotate'"></i>
          Muat ulang
        </button>
      </div>
      <p v-if="adminSummaryError" class="mb-0 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{{ adminSummaryError }}</p>
      <div v-else-if="adminSummaryLoading && !adminSummary" class="py-4 text-center text-sm text-gray-500" role="status">Memuat ringkasan...</div>
      <div v-else-if="adminSummary" class="grid gap-4 sm:grid-cols-2">
        <div class="flex items-center gap-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700"><i class="fa-solid fa-user-group text-lg" aria-hidden="true"></i></span>
          <div>
            <p class="mb-1 text-sm font-medium text-gray-600">Guru dan Tendik terdaftar</p>
            <p class="mb-0 text-2xl font-bold text-blue-800">{{ adminSummary.teacherCount.toLocaleString('id-ID') }}</p>
          </div>
        </div>
        <div class="flex items-center gap-4 rounded-xl border border-green-100 bg-green-50 p-4">
          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700"><i class="fa-solid fa-map-location-dot text-lg" aria-hidden="true"></i></span>
          <div>
            <p class="mb-1 text-sm font-medium text-gray-600">Kab/Kota berpartisipasi</p>
            <p class="mb-0 text-2xl font-bold text-green-800">{{ adminSummary.kabKotaCount.toLocaleString('id-ID') }}</p>
          </div>
        </div>
      </div>
    </section>
    <section class="home-general-section card-modern bg-white p-6 md:p-8 rounded-xl border border-gray-200 fade-in-up delay-1 mb-8">
      <div class="home-general-heading text-center mb-8">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-3">
          <i class="fa-solid fa-house text-blue-600"></i>
        </div>
        <h2 class="mb-0 text-2xl font-bold text-gray-800">Menu Umum</h2>
        <p class="mb-0 text-sm text-gray-500 mt-1 max-w-xl mx-auto">
          Menu untuk akses Update Usulan, Format, Regulasi, dan Daftar Penerima Insentif.
        </p>
      </div>
      <div class="home-general-links flex flex-col sm:flex-row gap-3 justify-center">
        <a v-for="link in generalLinks" :key="link.label" :href="link.href" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center border align-middle text-sm rounded-md py-2 px-4 shadow-sm flex-1" @click="handleGeneralLinkClick($event, link)">
          <i class="fa-solid mr-2" :class="link.icon"></i>{{ link.label }}
        </a>
      </div>
    </section>
    <section class="home-search-section card-modern bg-white p-6 md:p-8 rounded-xl border border-gray-200 fade-in-up delay-2 mb-8" aria-labelledby="teacher-search-heading">
      <div class="home-search-heading text-center mb-6">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-3">
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>
        <h2 id="teacher-search-heading" class="mb-0 text-2xl font-bold text-gray-800">Cari Data Penerima Insentif</h2>
        <p class="mb-0 text-sm text-gray-500 mt-1">Cari berdasarkan nama guru atau tenaga kependidikan penerima Insentif di lingkungan Bimas Kristen Kanwil Kemenag Prov. Jateng</p>
      </div>
      <form id="teacher-search-form" class="teacher-search-form" role="search" @submit.prevent="submitSearch">
        <label class="sr-only" for="teacher-name">Nama guru</label>
        <input id="teacher-name" v-model="query" class="teacher-search-input" name="teacher-name" type="search" placeholder="Ketik nama..." autocomplete="off" maxlength="100">
        <label class="sr-only" for="teacher-region">Kabupaten/Kota</label>
        <div class="teacher-search-location" :class="{ 'has-selection': region }">
          <i class="fa-solid fa-city teacher-search-location-icon" aria-hidden="true"></i>
          <select id="teacher-region" v-model="region" class="teacher-search-select">
              <option value="">Kab/Kota</option>
              <option v-for="[value, label] in regions" :key="value" :value="value">{{ label }}</option>
            </select>
        </div>
        <button v-if="isAdmin || !captchaToken" class="btn-primary teacher-search-button" type="submit" :disabled="loading">
            <i v-if="loading" class="fa-solid fa-spinner fa-spin mr-2" aria-hidden="true"></i>
            <i v-else class="fa-solid fa-magnifying-glass mr-2" aria-hidden="true"></i>
            <span>{{ loading ? 'Memproses...' : 'Cari' }}</span>
          </button>
      </form>
      <div v-if="captchaToken && !isAdmin" class="teacher-search-captcha" role="group" aria-labelledby="teacher-search-captcha-question">
        <div class="teacher-search-captcha-content">
          <p id="teacher-search-captcha-question" class="teacher-search-captcha-question">Hitung soal matematika pada gambar:</p>
          <img :src="captchaImage" class="teacher-search-captcha-image" width="280" height="80" alt="Soal matematika verifikasi dalam bentuk gambar">
          <div class="teacher-search-captcha-controls">
            <label for="teacher-search-captcha-answer" class="teacher-search-captcha-answer-label">Jawaban</label>
            <input id="teacher-search-captcha-answer" v-model="captchaAnswer" class="teacher-search-captcha-input" type="number" inputmode="numeric" min="0" max="18" step="1" autocomplete="off" @keydown.enter.prevent="submitSearch">
            <button class="teacher-search-captcha-refresh" type="button" :disabled="loading" @click="refreshCaptcha">Ganti soal</button>
          </div>
          <p class="teacher-search-captcha-help">Jawab pertanyaan ini lalu pilih “Cari”.</p>
        </div>
        <div class="teacher-search-captcha-actions">
          <button class="btn-primary teacher-search-button" type="button" :disabled="loading" @click="submitSearch">
              <i v-if="loading" class="fa-solid fa-spinner fa-spin mr-2" aria-hidden="true"></i>
              <i v-else class="fa-solid fa-magnifying-glass mr-2" aria-hidden="true"></i>
              Cari
            </button>
        </div>
      </div>
      <p class="teacher-search-status" :class="{ 'is-error': isError }" role="status" aria-live="polite">{{ status }}</p>
      <div v-if="teachers.length" class="teacher-results">
        <div class="teacher-results-scroll">
          <table class="teacher-results-table">
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Satminkal</th>
                <th scope="col">Kab/Kota</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(teacher, index) in pageTeachers" :key="`${teacher.name}-${index}`">
                <td class="fw-semibold">{{ teacher.name }}</td>
                <td>{{ teacher.satminkal }}</td>
                <td>{{ teacher.kabKota }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <nav v-if="pageCount > 1" class="teacher-pagination" aria-label="Navigasi halaman hasil pencarian">
          <button class="teacher-pagination-button" type="button" aria-label="Halaman sebelumnya" :disabled="currentPage === 1" @click="currentPage--"><i class="fa-solid fa-angle-left"></i></button>
          <span class="teacher-pagination-status">Halaman {{ currentPage }} dari {{ pageCount }}</span>
          <button class="teacher-pagination-button" type="button" aria-label="Halaman berikutnya" :disabled="currentPage === pageCount" @click="currentPage++"><i class="fa-solid fa-angle-right"></i></button>
        </nav>
      </div>
    </section>
    <section class="home-teacher-section card-modern bg-white p-6 md:p-8 rounded-xl border border-gray-200 fade-in-up delay-2 mb-8">
      <div class="text-center mb-10">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-3">
          <i class="fa-solid fa-folder-open text-xl"></i>
        </div>
        <h2 class="mb-0 text-2xl font-bold text-gray-800">Layanan Pemberkasan Guru 2026</h2>
        <p class="mb-0 text-sm text-gray-500 mt-2 max-w-2xl mx-auto">
          Pilih pantauan untuk melihat status dan mengunggah berkas pada periode yang sesuai.
        </p>
      </div>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RouterLink
          v-for="link in teacherMonitorLinks"
          :key="link.url"
          :to="link.url"
          class="home-monitor-button flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-800 transition-colors hover:bg-blue-100"
          @click="showToast(link.toast)"
        >
          <span class="flex items-center gap-3">
            <i class="fa-solid text-xl" :class="link.icon" aria-hidden="true"></i>
            <span>
              <span class="block font-bold">{{ link.label }}</span>
              <span class="block text-xs text-blue-700">{{ link.description }}</span>
            </span>
          </span>
          <i class="fa-solid fa-arrow-right shrink-0" aria-hidden="true"></i>
        </RouterLink>
      </div>
    </section>
    <section class="home-berkas-section card-modern bg-white p-6 md:p-8 rounded-xl border border-gray-200 fade-in-up delay-2 mb-8">
      <div class="text-center mb-10">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-3">
          <i class="fa-solid fa-folder-open text-xl"></i>
        </div>
        <h2 class="mb-0 text-2xl font-bold text-gray-800">Layanan Pemberkasan Tenaga Kependidikan SPKK 2026</h2>
        <p class="mb-0 text-sm text-gray-500 mt-2 max-w-2xl mx-auto">
          Pilih pantauan untuk melihat status dan mengunggah berkas pada periode yang sesuai.
        </p>
      </div>
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <RouterLink v-for="card in spkkCards" :key="card.url" :to="card.url" class="home-monitor-button flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-800 transition-colors hover:bg-blue-100">
          <span class="flex items-center gap-3">
              <i class="fa-solid text-xl" :class="card.icon" aria-hidden="true"></i>
              <span>
                <span class="block font-bold">{{ card.label }}</span>
                <span class="block text-xs text-blue-700">{{ card.description }}</span>
              </span>
          </span>
          <i class="fa-solid fa-arrow-right shrink-0" aria-hidden="true"></i>
        </RouterLink>
      </div>
    </section>
    <Teleport to="body">
      <div v-if="activeGeneralPreview" class="portal-embed-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="general-preview-title" @click.self="activeGeneralPreview = null">
        <section class="portal-embed-modal-dialog">
          <header class="portal-embed-modal-header">
            <h2 id="general-preview-title">{{ activeGeneralPreview.label }}</h2>
            <button type="button" class="portal-embed-modal-close" aria-label="Tutup pratinjau" @click="activeGeneralPreview = null">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </header>
          <iframe :src="activeGeneralPreview.previewUrl" :title="`Pratinjau ${activeGeneralPreview.label}`" class="portal-embed-modal-frame"></iframe>
        </section>
      </div>
    </Teleport>
  </div>
</template>
