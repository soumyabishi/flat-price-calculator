<script setup lang="ts">
// Compass rose for the plan. The architect's north symbol points straight up the sheet, and the plan is drawn the same way up.
withDefaults(defineProps<{ size?: number }>(), { size: 72 })
</script>

<template>
  <svg
    :width="size" :height="size" viewBox="0 0 72 72" role="img"
    aria-label="Compass: north is at the top of the plan, the corridor side"
    class="text-muted"
  >
    <circle cx="36" cy="36" r="24" fill="var(--ui-bg)" fill-opacity="0.9" stroke="currentColor" stroke-opacity="0.35" />
    <!-- ticks -->
    <path d="M36 14v4M36 54v4M14 36h4M54 36h4" stroke="currentColor" stroke-opacity="0.5" stroke-width="1.5" stroke-linecap="round" />
    <!-- needle: north half filled in the accent colour -->
    <path d="M36 19l5 17h-10z" fill="var(--ui-primary)" />
    <path d="M36 53l5-17h-10z" fill="currentColor" fill-opacity="0.35" />
    <circle cx="36" cy="36" r="2" fill="var(--ui-bg)" stroke="currentColor" stroke-opacity="0.6" />
    <!-- letters -->
    <g font-size="10" font-weight="700" text-anchor="middle" dominant-baseline="central" font-family="inherit">
      <text x="36" y="6.5" fill="var(--ui-primary)">N</text>
      <text x="36" y="65.5" fill="currentColor">S</text>
      <text x="66" y="36" fill="currentColor">E</text>
      <text x="6" y="36" fill="currentColor">W</text>
    </g>
  </svg>
</template>
