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
  <div>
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

<style scoped>
  .category-switch {
    position: relative;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: min(100%, 28rem);
    padding: 4px;
    border-radius: 9999px;
    background: #f1f5f9;
  }

  .category-switch-indicator {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc(50% - 4px);
    border-radius: 9999px;
    background: #1d4ed8;
    box-shadow: 0 1px 3px rgb(15 23 42 / 18%);
    transition: transform 180ms ease;
  }

  .category-switch-indicator--berjalan {
    transform: translateX(100%);
  }

  .category-switch-link {
    position: relative;
    z-index: 1;
    border-radius: 9999px;
    padding: 0.625rem 1rem;
    color: #475569;
    font-size: 0.875rem;
    font-weight: 600;
    text-align: center;
    text-decoration: none;
    transition: color 180ms ease;
  }

  .category-switch-link--active {
    color: #fff;
  }

  .category-switch-link:focus-visible {
    outline: 2px solid #1d4ed8;
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    .category-switch-indicator,
    .category-switch-link {
      transition: none;
    }
  }
</style>
