<script setup>
  import {
    computed,
    onMounted,
    onUnmounted,
    ref,
    watch
  } from 'vue';
  import portalApi from '../services/api.js';
  import { regions } from '../config/regions.js';
  import { teacherUploadLinks, spkkUploadLinks } from '../config/teacherUploadLinks.js';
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
  const singlePageData = ref([]);
  const combinedRows = ref([]);
  const filteredCount = ref(0);
  const loading = ref(false);
  const errorMessage = ref('');
  const activeUploadUrl = ref('');
  const activeUploadTitle = ref('');
  const query = ref('');
  const region = ref('');
  const verificationFilter = ref('');
  const hasQuery = ref(false);
  const submittedSearch = ref(null);
  const page = ref(1);
  const pageSize = 12;
  const categoryLabel = computed(() => props.workflow.startsWith('berjalan') ? 'Bulan Berjalan' : 'Ajuan');
  const combinedTeacherGroups = computed(() => {
    const teachers = new Map();
    combinedRows.value.forEach(row => {
      const key = normalizeName(row.nama) || `${row.workflow}:${row.no}`;
      if (!teachers.has(key)) teachers.set(key, []);
      teachers.get(key).push(row);
    });
    return [...teachers.values()];
  });
  const pageCount = computed(() => props.combined ?
    Math.max(1, Math.ceil(combinedTeacherGroups.value.length / pageSize)) :
    Math.max(1, Math.ceil(filteredCount.value / pageSize)));
  const pageData = computed(() => props.combined ?
    combinedTeacherGroups.value
      .slice((page.value - 1) * pageSize, page.value * pageSize)
      .flat() :
    singlePageData.value.slice((page.value - 1) * pageSize, page.value * pageSize));
  const pageTeacherGroups = computed(() => props.combined ?
    combinedTeacherGroups.value.slice((page.value - 1) * pageSize, page.value * pageSize) :
    pageData.value.map(row => [row]));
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
  function normalizeName(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  function normalizeRegion(value) {
    return String(value || '').trim().toLowerCase()
      .replace(/^kabupaten\b/, 'kab')
      .replace(/[^a-z0-9]/g, '');
  }
  function mergedFieldValue(rows, field) {
    const values = rows.map(row => String(row[field] || '').trim() || '—');
    if (new Set(values).size === 1) return values[0];
    return rows.map((row, index) => `${row.periode}: ${values[index]}`).join(' / ');
  }
  function uploadUrlFor(row) {
    return (props.audience === 'spkk' ? spkkUploadLinks : teacherUploadLinks)[row.workflow] || '';
  }
  function openUploadModal(url, sourcePeriod) {
    const embedUrl = new URL(url);
    embedUrl.searchParams.set('embedded', 'true');
    activeUploadTitle.value = `Unggah Berkas ${categoryLabel.value} ${sourcePeriod}`;
    activeUploadUrl.value = embedUrl.toString();
  }
  function closeUploadModal() {
    activeUploadUrl.value = '';
    activeUploadTitle.value = '';
  }
  function handleUploadModalKeydown(event) {
    if (event.key === 'Escape' && activeUploadUrl.value) closeUploadModal();
  }
  function statusClass(value) {
    const status = String(value || '').toLowerCase();
    if (status.includes('belum dicek')) return 'badge bg-light text-secondary border';
    if (status.includes('catatan khusus')) return 'badge bg-primary-subtle text-primary-emphasis border border-primary-subtle text-wrap';
    if (status.includes('perbaikan')) return 'badge bg-warning-subtle text-dark border border-warning-subtle text-wrap';
    if (status.includes('lengkap')) return 'badge bg-success-subtle text-success-emphasis border border-success-subtle';
    if (status.includes('sudah print')) return 'badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle';
    return 'badge bg-light text-dark border text-wrap';
  }
  function statusLines(value) {
    return String(value || '')
      .replace(/\\r\\n|\\n|\\r/g, '\n')
      .split(/\r\n|\r|\n/);
  }
  function collectionClass(value) {
    const status = String(value || '').toLowerCase();
    if (!status || status.includes('belum')) return 'badge bg-danger-subtle text-danger-emphasis border border-danger-subtle';
    if (status.includes('sudah') || status.includes('lengkap')) return 'badge bg-success-subtle text-success-emphasis border border-success-subtle';
    return 'badge bg-light text-secondary border';
  }
  let loadSequence = 0;
  function clearSearchResults() {
    singlePageData.value = [];
    combinedRows.value = [];
    filteredCount.value = 0;
    errorMessage.value = '';
    loading.value = false;
  }
  async function loadData(search) {
    const sequence = ++loadSequence;
    const searchQuery = search.query || search.region.replace(/^(KAB\.|KOTA)\s+/i, '');
    document.body.dataset.portalWorkflow = props.workflow;
    loading.value = true;
    errorMessage.value = '';
    try {
      const results = await Promise.all(dataWorkflows.value.map(async source => {
        try {
          const fetchPage = async pageNumber => {
            const result = await portalApi.publicCall('ambilDataSheetPengumpulanIndex2', [], {
              page: pageNumber,
              pageSize: 50,
              q: searchQuery,
              status: search.status,
              workflow: source.workflow
            });
            if (!result || !Array.isArray(result.dataList) ||
              !Number.isInteger(result.filteredCount) ||
              !Number.isInteger(result.totalCount)) {
              throw new Error('api_invalid_response');
            }
            return result;
          };
          const result = await fetchPage(1);
          let dataList = result.dataList;
          const sourcePages = Math.ceil(result.filteredCount / 50);
          if (sourcePages > 1) {
            const remainingPages = await Promise.all(
              Array.from({ length: sourcePages - 1 }, (_, index) => fetchPage(index + 2))
            );
            if (remainingPages.some(pageResult =>
              pageResult.filteredCount !== result.filteredCount ||
              pageResult.totalCount !== result.totalCount
            )) {
              throw new Error('api_invalid_response');
            }
            dataList = dataList.concat(...remainingPages.map(pageResult => pageResult.dataList));
          }
          if (dataList.length !== result.filteredCount) throw new Error('api_invalid_response');
          return { ...source, result, dataList };
        } catch (error) {
          return { ...source, error };
        }
      }));
      if (sequence !== loadSequence) return;
      const loaded = results.filter(source => !source.error);
      if (!loaded.length) throw results[0]?.error || new Error('api_invalid_response');

      const rows = loaded.flatMap(source => source.dataList.map((row, index) => ({
        ...row,
        workflow: source.workflow,
        periode: source.period,
        no: row.no || index + 1,
        keterangan: row.keterangan || 'Belum Mengumpulkan',
        perbaikan: row.perbaikan || 'Belum dicek'
      }))).filter(row => !search.region || normalizeRegion(row.kabkota) === normalizeRegion(search.region));
      filteredCount.value = rows.length;
      if (props.combined) {
        const teachers = new Map();
        rows.forEach(row => {
          const key = normalizeName(row.nama) || `${row.workflow}:${row.no}`;
          if (!teachers.has(key)) teachers.set(key, []);
          teachers.get(key).push(row);
        });
        combinedRows.value = [...teachers.values()].flatMap((teacherRows, index) =>
          teacherRows
            .sort((a, b) => a.workflow.localeCompare(b.workflow))
            .map(row => ({
              ...row,
              no: index + 1
            }))
        );
        singlePageData.value = [];
      } else {
        singlePageData.value = rows;
        combinedRows.value = [];
      }
      const failed = results.filter(source => source.error);
      if (failed.length) {
        errorMessage.value = failed.map(source =>
          `Data periode ${source.period} tidak dapat dimuat: ${portalApi.showApiError(source.error)}`
        ).join(' ');
      }
    } catch (error) {
      if (sequence === loadSequence) {
        singlePageData.value = [];
        combinedRows.value = [];
        filteredCount.value = 0;
        errorMessage.value = portalApi.showApiError(error);
      }
    } finally {
      if (sequence === loadSequence) loading.value = false;
    }
  }
  function submitSearch() {
    const search = { query: query.value.trim(), region: region.value, status: verificationFilter.value };
    page.value = 1;
    clearSearchResults();
    if (!search.query && !search.region) {
      loadSequence += 1;
      hasQuery.value = false;
      submittedSearch.value = null;
      return;
    }
    hasQuery.value = true;
    submittedSearch.value = search;
    void loadData(search);
  }
  watch(() => props.workflow, () => {
    page.value = 1;
    if (submittedSearch.value) void loadData(submittedSearch.value);
    else document.body.dataset.portalWorkflow = props.workflow;
  }, {
    immediate: true
  });
  onMounted(() => window.addEventListener('keydown', handleUploadModalKeydown));
  onUnmounted(() => {
    loadSequence += 1;
    window.removeEventListener('keydown', handleUploadModalKeydown);
  });
</script>

<template>
  <div class="public-monitor-view">
    <section class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-8">
    <div class="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div>
        <p class="mb-1 text-xs font-bold uppercase tracking-wide text-blue-700">{{ period }}</p>
        <h2 class="mb-1 text-2xl font-bold text-gray-900">{{ title }}</h2>
        <p class="mb-0 text-sm text-gray-600">Cari status berkas berdasarkan nama, daerah, atau sekolah.</p>
      </div>
      <RouterLink to="/" class="btn btn-outline-primary d-inline-flex align-items-center gap-2 rounded-pill px-4 py-2 fw-semibold align-self-start">
        <span aria-hidden="true">←</span>Kembali
      </RouterLink>
    </div>
    <form class="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4 md:p-5" @submit.prevent="submitSearch">
      <label for="public-monitor-search" class="mb-2 block text-sm font-bold text-gray-800">Cari nama {{ audience === 'spkk' ? 'tenaga kependidikan' : 'guru' }}</label>
      <div class="flex flex-col gap-3 sm:flex-row">
        <input id="public-monitor-search" v-model="query" type="search" maxlength="100" autocomplete="off" class="form-control min-w-0 flex-1" placeholder="Ketik nama untuk mencari...">
        <select v-model="region" class="form-select sm:w-56" aria-label="Filter Kab/Kota">
          <option value="">Semua Kab/Kota</option>
          <option v-for="[value, label] in regions" :key="value" :value="value">{{ label }}</option>
        </select>
        <select v-model="verificationFilter" class="form-select sm:w-56" aria-label="Filter status verval">
          <option value="">Semua status verval</option>
          <option value="perbaikan">Perbaikan</option>
          <option value="catatan">Catatan Khusus</option>
        </select>
        <button type="submit" class="btn btn-primary">Cari</button>
      </div>
      <p class="mb-0 mt-2 text-xs text-gray-600">Cari nama atau sekolah, dan pilih Kab/Kota jika diperlukan.</p>
    </form>
    <div v-if="!hasQuery" class="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
      Masukkan nama atau sekolah, atau pilih Kab/Kota, lalu tekan Cari.
    </div>
    <p v-else-if="!loading && filteredCount" class="mb-3 text-sm font-medium text-gray-600">Ditemukan {{ filteredCount }} hasil pencarian.</p>
    <div v-if="hasQuery && errorMessage" class="alert mb-3" :class="pageData.length ? 'alert-warning' : 'alert-danger'" role="alert">{{ errorMessage }}</div>
    <div v-if="hasQuery && loading" class="rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-600">
      <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Memuat data dari server...
    </div>
    <div v-if="hasQuery && !loading && (!errorMessage || pageData.length)" class="public-monitor-table-wrap table-responsive touch-pan-x overflow-x-auto overscroll-x-contain rounded-xl border border-gray-200">
      <table class="table table-hover table-fixed public-monitor-table mb-0 align-middle">
        <colgroup v-if="combined" class="public-monitor-columns-combined">
          <col>
          <col>
          <col>
          <col>
          <col>
          <col>
          <col>
          <col>
        </colgroup>
        <colgroup v-else class="public-monitor-columns-single">
          <col>
          <col>
          <col>
          <col>
          <col>
          <col>
          <col>
        </colgroup>
        <thead class="table-light">
          <tr>
            <th>No</th>
            <th>Nama {{ audience === 'spkk' ? 'Tenaga Kependidikan' : 'Guru' }}</th>
            <th>Kab/Kota</th>
            <th>Satminkal / Sekolah</th>
            <th v-if="combined">Periode</th>
            <th>Keterangan</th>
            <th>Verval</th>
            <th>Unggah Berkas</th>
          </tr>
        </thead>
        <tbody>
          <template v-if="combined">
            <template v-for="teacherRows in pageTeacherGroups" :key="`${teacherRows[0].workflow}-${teacherRows[0].nama}`">
              <tr v-for="(row, rowIndex) in teacherRows" :key="`${row.workflow}-${row.no}-${row.nama}`">
                <template v-if="rowIndex === 0">
                  <td :rowspan="teacherRows.length" class="text-secondary">{{ teacherRows[0].no }}</td>
                  <td :rowspan="teacherRows.length" class="fw-semibold text-dark">{{ teacherRows[0].nama }}</td>
                  <td :rowspan="teacherRows.length">{{ mergedFieldValue(teacherRows, 'kabkota') }}</td>
                  <td :rowspan="teacherRows.length" class="min-w-48">{{ mergedFieldValue(teacherRows, 'satminkal') }}</td>
                </template>
                <td>{{ row.periode }}</td>
                <td><span :class="[collectionClass(row.keterangan), 'text-wrap']">{{ row.keterangan }}</span></td>
                <td><span :class="[statusClass(row.perbaikan), 'text-start', 'text-wrap', 'review-status-label']"><template v-for="(line, index) in statusLines(row.perbaikan)" :key="index"><br v-if="index">{{ line }}</template></span></td>
                <td>
                  <button
                    v-if="uploadUrlFor(row)"
                    type="button"
                    class="btn btn-primary btn-sm"
                    @click="openUploadModal(uploadUrlFor(row), row.periode)"
                  >
                    <i class="fa-solid fa-upload me-1"></i>Unggah
                  </button>
                  <span v-else class="text-secondary">—</span>
                </td>
              </tr>
            </template>
          </template>
          <template v-else>
            <tr v-for="row in pageData" :key="`${row.workflow}-${row.no}-${row.nama}`">
              <td class="text-secondary">{{ row.no }}</td>
              <td class="fw-semibold text-dark">{{ row.nama }}</td>
              <td>{{ row.kabkota }}</td>
              <td class="min-w-48">{{ row.satminkal }}</td>
              <td><span :class="[collectionClass(row.keterangan), 'text-wrap']">{{ row.keterangan }}</span></td>
              <td><span :class="[statusClass(row.perbaikan), 'text-start', 'text-wrap', 'review-status-label']"><template v-for="(line, index) in statusLines(row.perbaikan)" :key="index"><br v-if="index">{{ line }}</template></span></td>
              <td>
                <button
                  v-if="uploadUrlFor(row)"
                  type="button"
                  class="btn btn-primary btn-sm"
                  @click="openUploadModal(uploadUrlFor(row), row.periode)"
                >
                  <i class="fa-solid fa-upload me-1"></i>Unggah
                </button>
                <span v-else class="text-secondary">—</span>
              </td>
            </tr>
          </template>
          <tr v-if="pageData.length === 0">
            <td :colspan="combined ? 8 : 7" class="py-5 text-center text-sm text-gray-500">Tidak ada data yang sesuai dengan pencarian.</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-if="hasQuery && !loading && (!errorMessage || pageData.length)" class="public-monitor-cards">
      <article
        v-for="teacherRows in pageTeacherGroups"
        :key="`card-${teacherRows[0].workflow}-${teacherRows[0].nama}`"
        class="public-monitor-card"
      >
        <header class="public-monitor-card-header">
          <span class="public-monitor-card-number">{{ teacherRows[0].no }}</span>
          <h3>{{ teacherRows[0].nama }}</h3>
        </header>
        <dl class="public-monitor-card-details">
          <div>
            <dt>Kab/Kota</dt>
            <dd>{{ mergedFieldValue(teacherRows, 'kabkota') }}</dd>
          </div>
          <div>
            <dt>Satminkal / Sekolah</dt>
            <dd>{{ mergedFieldValue(teacherRows, 'satminkal') }}</dd>
          </div>
        </dl>
        <section
          v-for="row in teacherRows"
          :key="`card-${row.workflow}-${row.no}-${row.nama}`"
          class="public-monitor-card-period"
        >
          <div class="public-monitor-card-period-info">
            <h4 v-if="combined">{{ row.periode }}</h4>
            <dl class="public-monitor-card-details">
              <div>
                <dt>Keterangan</dt>
                <dd><span :class="[collectionClass(row.keterangan), 'text-wrap']">{{ row.keterangan }}</span></dd>
              </div>
              <div>
                <dt>Verval</dt>
                <dd><span :class="[statusClass(row.perbaikan), 'text-start', 'text-wrap', 'review-status-label']"><template v-for="(line, index) in statusLines(row.perbaikan)" :key="index"><br v-if="index">{{ line }}</template></span></dd>
              </div>
            </dl>
          </div>
          <div class="public-monitor-card-upload">
            <button
              v-if="uploadUrlFor(row)"
              type="button"
              class="btn btn-primary btn-sm"
              @click="openUploadModal(uploadUrlFor(row), row.periode)"
            >
              <i class="fa-solid fa-upload me-1"></i>Unggah
            </button>
            <span v-else class="text-secondary">Tautan unggah belum tersedia.</span>
          </div>
        </section>
      </article>
      <p v-if="pageData.length === 0" class="public-monitor-empty">Tidak ada data yang sesuai dengan pencarian.</p>
    </div>
    <div v-if="hasQuery && !loading && pageData.length" class="mt-4 flex flex-wrap items-center justify-between gap-3">
      <button class="btn btn-outline-secondary btn-sm" :disabled="page === 1" @click="page--">← Sebelumnya</button>
      <span class="text-sm text-gray-600">Halaman {{ page }} dari {{ pageCount }}</span>
      <button class="btn btn-outline-secondary btn-sm" :disabled="page === pageCount" @click="page++">Selanjutnya →</button>
    </div>
    </section>
    <section class="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm md:p-8" aria-labelledby="upload-heading">
      <p class="mb-1 text-xs font-bold uppercase tracking-wide text-blue-700">{{ period }}</p>
      <h3 id="upload-heading" class="mb-1 text-lg font-bold text-gray-900">Unggah Berkas {{ categoryLabel }}</h3>
      <p class="mb-4 text-sm text-gray-600">Pilih periode yang sesuai untuk mengunggah berkas.</p>
      <div class="flex flex-wrap justify-center gap-3">
        <template v-for="source in dataWorkflows" :key="source.workflow">
          <button
            v-if="uploadUrlFor(source)"
            type="button"
            class="btn btn-outline-primary d-inline-flex align-items-center gap-2 px-4 py-3"
            @click="openUploadModal(uploadUrlFor(source), source.period)"
          >
            <i class="fa-solid fa-upload" aria-hidden="true"></i>Unggah {{ categoryLabel }} {{ source.period }}
          </button>
          <span v-else class="text-sm text-gray-600">Tautan unggah {{ source.period }} belum tersedia.</span>
        </template>
      </div>
    </section>
    <Teleport to="body">
      <div v-if="activeUploadUrl" class="portal-embed-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="upload-modal-title" @click.self="closeUploadModal">
        <section class="portal-embed-modal-dialog">
          <header class="portal-embed-modal-header">
            <h2 id="upload-modal-title">{{ activeUploadTitle }}</h2>
            <button type="button" class="portal-embed-modal-close" aria-label="Tutup formulir unggah" @click="closeUploadModal">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </header>
          <iframe :src="activeUploadUrl" :title="activeUploadTitle" class="portal-embed-modal-frame"></iframe>
        </section>
      </div>
    </Teleport>
  </div>
</template>
