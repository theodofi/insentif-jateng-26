<script setup>
  import {
    computed
  } from 'vue';
  import AdminDashboardView from './AdminDashboardView.vue';
  import PublicMonitorView from './PublicMonitorView.vue';

  const props = defineProps({
    mode: {
      type: String,
      required: true
    },
    category: {
      type: String,
      required: true
    },
    audience: {
      type: String,
      default: 'guru'
    }
  });
  const workflow = computed(() => `${props.category}${props.audience === 'spkk' ? 'Spkk' : ''}JanJun`);
  const periodLabel = 'Januari-Juni & Juli-Desember';
  const sectionPath = computed(() => `${props.mode === 'admin' ? '/admin' : '/pantau'}${props.audience === 'spkk' ? '/spkk' : ''}`);
  const categoryLabel = computed(() => props.category === 'berjalan' ? 'Bulan Berjalan' : 'Ajuan');
  const dashboardKey = computed(() => `${props.mode}-${props.category}-${props.audience}`);
  const title = computed(() =>
    `${props.mode === 'admin' ? `Panel Admin ${categoryLabel.value}` : `Pantau Berkas ${categoryLabel.value}`}${props.audience === 'spkk' ? ' Tenaga Kependidikan SPKK' : ''}`
  );
  const DashboardComponent = computed(() =>
    props.mode === 'admin' ? AdminDashboardView : PublicMonitorView
  );
</script>

<template>
  <div class="combined-dashboard">
    <nav class="mb-6 flex justify-center" aria-label="Pilih jenis berkas">
      <div class="category-switch">
        <span
          class="category-switch-indicator"
          :class="{ 'category-switch-indicator--berjalan': category === 'berjalan' }"
          aria-hidden="true"
        ></span>
        <RouterLink
          :to="`${sectionPath}/ajuan.html`"
          class="category-switch-link"
          :class="category === 'ajuan' ? 'category-switch-link--active' : ''"
          :aria-current="category === 'ajuan' ? 'page' : null"
        >
          Berkas Ajuan
        </RouterLink>
        <RouterLink
          :to="`${sectionPath}/berjalan.html`"
          class="category-switch-link"
          :class="category === 'berjalan' ? 'category-switch-link--active' : ''"
          :aria-current="category === 'berjalan' ? 'page' : null"
        >
          Bulan Berjalan
        </RouterLink>
      </div>
    </nav>
    <component
      :is="DashboardComponent"
      :key="dashboardKey"
      :workflow="workflow"
      :title="title"
      :period="periodLabel"
      :combined="true"
      :audience="audience"
    />
  </div>
</template>
