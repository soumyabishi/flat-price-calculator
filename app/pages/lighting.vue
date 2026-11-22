<script setup lang="ts">
useHead({
  title: 'FlatBuy — Lights & Fittings Guide',
  meta: [
    { name: 'description', content: 'Bedroom lighting guide: the 5 layers of light — cove, general (panel vs COB), bedside, eye-level cove and task lighting — with spacing, wattage and color rules.' },
  ],
})
</script>

<template>
  <div class="min-h-screen bg-default text-default">
    <UContainer class="py-6 sm:py-8 max-w-4xl px-4 sm:px-6">
      <header class="mb-8">
        <div class="flex items-center justify-between gap-4 flex-wrap">
          <div class="flex items-center gap-3">
            <div class="flex items-center justify-center size-11 rounded-xl bg-primary text-inverted shrink-0">
              <UIcon name="i-ph-lamp" class="size-5 sm:size-6" />
            </div>
            <div>
              <span class="text-sm font-semibold tracking-wide text-muted uppercase">FlatBuy · Interiors</span>
              <h1 class="text-xl sm:text-3xl font-bold text-highlighted leading-tight">
                Lights & Fittings — Bedroom Lighting Plan
              </h1>
            </div>
          </div>
          <div class="flex gap-2">
            <ColorModeButton />
            <UButton to="/interiors" variant="outline" color="neutral" size="sm" icon="i-ph-arrow-left">
              <span class="hidden sm:inline">Interiors</span>
            </UButton>
            <UButton to="/" variant="outline" color="neutral" size="sm" icon="i-ph-calculator">
              <span class="hidden sm:inline">Calculator</span>
            </UButton>
          </div>
        </div>
        <p class="mt-3 text-sm text-muted max-w-2xl">
          Most people hang one tube light — or one light in the false ceiling — and call it bedroom
          lighting. It's far more than that. This is how the five layers of light work, like a
          five-star hotel room.
        </p>
      </header>

      <div class="space-y-8">
        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-stack" class="size-5 text-primary" />The concept — layering
          </h2>
          <ul class="space-y-2.5 text-sm mb-3">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Think of a five-star hotel room:</strong> no single light source — you'll see multiple layers of light. Cove on top, panel lights below it, lamps, a light behind the study table or TV unit. The same idea as layering multiple pillows on the bed.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">A bedroom has 5 possible layers of light.</strong> The first three are mandatory — every bedroom should have them. The last two are optional — add them if the budget allows; even three layers will look good.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-arrow-fat-up" class="size-5 text-primary" />Layer 1 · Cove lights (mandatory)
          </h2>
          <p class="text-sm text-muted mb-3">
            The cove formed by the false ceiling creates the top layer — inward-facing, wall-facing or any
            design you like. What goes inside it is the real decision:
          </p>
          <div class="overflow-x-auto rounded-xl border border-default">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-default bg-elevated/40">
                  <th class="text-left py-2.5 px-4 font-medium text-muted">Option</th>
                  <th class="text-left py-2.5 px-4 font-medium text-muted">Verdict</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Tube light</td>
                  <td class="py-2.5 px-4 text-muted">Not recommended. Tubes come in fixed sizes (2–10 ft) but cove sizes vary — a 10.5 ft cove leaves a dark gap. Fails fast too.</td>
                </tr>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">LED strip</td>
                  <td class="py-2.5 px-4 text-muted">Second preference. Cheap and seamless, glue it along the cove for an even glow — but the glue dries and strips fall, turning light uneven.</td>
                </tr>
                <tr>
                  <td class="py-2.5 px-4 font-medium">Rope light</td>
                  <td class="py-2.5 px-4 text-muted">Best pick — seamless look and very durable. No glue on the back, so electricians often just leave it loose (black spots in the middle). Get it fixed properly with PVC clips from any hardware store.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul class="mt-3 space-y-2.5 text-sm">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-lightbulb" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Always warm white for layer 1.</strong> You switch on the cove when you come home tired and want to relax — warm white is the best light for that, giving gentle glow while you unwind.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-sun" class="size-5 text-primary" />Layer 2 · General lighting (mandatory, most important)
          </h2>
          <p class="text-sm text-muted mb-3">
            Lights below the false ceiling that light up the whole room — panel lights or COB lights.
            This is the layer that matters most.
          </p>
          <ul class="space-y-2.5 text-sm mb-3">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-ruler" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Keep lights 9–12 inches from the wall</strong> — too close and the light gets blocked on the wall, too far and it glares into your eyes.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-ruler" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Spacing (experience-based, bendable for special designs):</strong> two panel lights at least 5 ft apart; COB lights 3–4 ft apart is enough.</span>
            </li>
          </ul>
          <h3 class="font-semibold text-highlighted mb-2 text-sm uppercase tracking-wide">Panel vs COB</h3>
          <ul class="space-y-2.5 text-sm mb-3">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Designing yourself?</strong> Go all panel lights — or a panels + COB combination (the best decision). All-COB needs a lighting designer: COB beams are 40°, so wrongly spaced ones leave black spots and uneven light.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">The combo, in practice:</strong> 12–15 W panel lights at the four corners to light up the room (panels have a wide beam), plus COBs for design purposes — over a scenery or painting, above an accent chair, or washing the master wall behind the bed. If nothing needs highlighting, distribute COBs evenly between panels for the luxurious look.</span>
            </li>
          </ul>
          <h3 class="font-semibold text-highlighted mb-2 text-sm uppercase tracking-wide">How many watts — the thumb rule</h3>
          <div class="rounded-xl border border-default bg-elevated/40 p-4 text-sm mb-3">
            <span class="text-muted">Room area × <strong class="text-highlighted">0.7</strong> = total watts</span> — a 100 sq ft room needs ~70 W (seven 10 W panels, or ~ twelve 6 W). All-COB rooms need <strong class="text-highlighted">80%</strong> (narrower beams → more watts).
          </div>
          <ul class="space-y-2.5 text-sm">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-info" class="size-5 text-muted shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">It's a thumb rule, not exact science</strong> (the foot-candle formula is complex). Duplex homes, very tall ceilings or rooms with many windows — take a designer's help with exact calculations.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-info" class="size-5 text-muted shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">All lights ON will feel too bright</strong> — that's intentional, sized for guests and parties. Fit a dimmer, or divide the lights across 2–3 switches so daily use runs 1–2 switches (33–66% light).</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-lightbulb" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Color of this layer:</strong> skip cool white entirely. Relax-only bedroom → warm white. If you work, eat or hang out in the bedroom → natural white — good for relaxing and fine for work.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-lightbulb-filament" class="size-5 text-primary" />Layer 3 · Bedside eye-level lights (mandatory)
          </h2>
          <p class="text-sm text-muted mb-3">
            The light above the bedside table. Use exactly one of these three — never all together:
          </p>
          <div class="overflow-x-auto rounded-xl border border-default">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-default bg-elevated/40">
                  <th class="text-left py-2.5 px-4 font-medium text-muted">Option</th>
                  <th class="text-left py-2.5 px-4 font-medium text-muted">Verdict</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Hanging / pendant lamps</td>
                  <td class="py-2.5 px-4 text-muted">Best — available in many designs, gives a modern luxurious feel</td>
                </tr>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Wall lights</td>
                  <td class="py-2.5 px-4 text-muted">Look good but have become a bit old-fashioned</td>
                </tr>
                <tr>
                  <td class="py-2.5 px-4 font-medium">Bedside table lamps</td>
                  <td class="py-2.5 px-4 text-muted">Old-fashioned, and they hog the table space — no room left for laptop, phone and charger</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ul class="mt-3 space-y-2.5 text-sm">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-lightbulb" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Always warm white</strong> in this layer — looks more luxurious and relaxes the eyes.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-eye-closed" class="size-5 text-warning shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">The light source must never be exposed</strong> — the bulb or LED should always be covered by a shade, never directly visible.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-ruler" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Hang pendants at least 50 inches from the floor</strong> (≈18 in above the table). You can go higher, never lower.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-sparkle" class="size-5 text-primary" />Layer 4 · Eye-level cove (optional)
          </h2>
          <p class="text-sm text-muted mb-3">
            Light emerging from behind objects at eye level — behind a dressing mirror, or an LED strip
            behind the TV unit. Looks great.
          </p>
          <ul class="space-y-2.5 text-sm">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">LED density: 120 LED/metre for eye-level coves.</strong> Strips come as 90, 120, 144 or 240 LED/m — higher is brighter, but at eye level that's harsh. Avoid 240 here. (For the ceiling cove of layer 1, 240/m is fine.)</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-lightbulb" class="size-5 text-primary shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Warm white or natural white</strong> — either works, per your taste.</span>
            </li>
          </ul>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-target" class="size-5 text-primary" />Layer 5 · Task lighting (optional, hardest)
          </h2>
          <p class="text-sm text-muted mb-3">
            Light where you do a specific task — the trickiest layer to plan:
          </p>
          <div class="overflow-x-auto rounded-xl border border-default mb-3">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-default bg-elevated/40">
                  <th class="text-left py-2.5 px-4 font-medium text-muted">Task spot</th>
                  <th class="text-left py-2.5 px-4 font-medium text-muted">What to use</th>
                  <th class="text-right py-2.5 px-4 font-medium text-muted">Color</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Study table</td>
                  <td class="py-2.5 px-4 text-muted">A dedicated light above it</td>
                  <td class="py-2.5 px-4 text-right">Cool white</td>
                </tr>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Wardrobe / almirah inside</td>
                  <td class="py-2.5 px-4 text-muted">Interior light — counts as task lighting</td>
                  <td class="py-2.5 px-4 text-right">Natural white</td>
                </tr>
                <tr class="border-b border-default/50">
                  <td class="py-2.5 px-4 font-medium">Dressing table</td>
                  <td class="py-2.5 px-4 text-muted">LED mirror — light falls on your face while grooming</td>
                  <td class="py-2.5 px-4 text-right">Natural white</td>
                </tr>
                <tr>
                  <td class="py-2.5 px-4 font-medium">LED night light</td>
                  <td class="py-2.5 px-4 text-muted">Low on the wall — the five-star hotel touch that makes the room look luxurious</td>
                  <td class="py-2.5 px-4 text-right">Warm white</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 class="text-lg font-bold text-highlighted mb-3 flex items-center gap-2">
            <UIcon name="i-ph-gift" class="size-5 text-primary" />Bonus · Profile lights
          </h2>
          <ul class="space-y-2.5 text-sm">
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Fits any layer:</strong> ceiling (layer 2), above the bedside table (layer 3), or layers 4–5 depending on use — very decor-friendly and gives normal light too.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-warning-circle" class="size-5 text-warning shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Don't use profile lights alone</strong> as the room's general lighting — combine them with panel or COB lights; they still need those alongside.</span>
            </li>
            <li class="flex gap-2.5">
              <UIcon name="i-ph-check-circle" class="size-5 text-success shrink-0 mt-0.5" />
              <span><strong class="text-highlighted">Aluminum depth:</strong> the back channel comes in several depths — for a normal bedroom ceiling, a 25 mm deep aluminum profile is the best choice.</span>
            </li>
          </ul>
        </section>
      </div>

      <footer class="mt-10 text-center text-xs text-muted">
        Based on
        <a
          href="https://www.youtube.com/watch?v=CGE3iaeiqMc"
          target="_blank"
          rel="noopener"
          class="text-primary hover:underline"
        >this YouTube guide on bedroom lighting layers</a>
        ·
        <NuxtLink to="/interiors" class="text-primary hover:underline">All interior guides</NuxtLink>
      </footer>
    </UContainer>
  </div>
</template>
