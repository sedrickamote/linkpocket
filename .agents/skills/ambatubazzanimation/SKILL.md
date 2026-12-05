---
name: ambatubazzanimation
description: >-
  Signature Apple-grade smooth cascade animation and coarse layout staggering for React, Framer Motion, and Tailwind CSS.
  Use when designing or adding page entrance animations, eliminating chat/table layout shake, orchestrating 3-to-4 stage visual reveals,
  or making UI pages feel calm, physical, and premium like Apple macOS and iOS Settings.
---

# Ambatubazz Animation System (Apple-Grade Coarse Motion)

The **Ambatubazz Animation** system delivers a calm, physical, premium visual feel modeled after Apple's macOS and iOS Settings. Rather than animating dozens of individual micro-elements (which causes visual clutter, layout shifts, and scrollbar jitter), it orchestrates **3 to 4 coarse layout blocks** in a continuous, deceleration-governed cascade.

---

## 1. Core Motion Tokens

All page animations share the exact Apple quadratic deceleration curve:

```ts
// Motion Tokens (framer-motion)
export const AMBATUBAZZ_EASE = [0.25, 0.46, 0.45, 0.94] as const;

export const STAGGER_CONTAINER_VARIANTS = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.09, // 90ms rhythm between layout stages
      delayChildren: 0.04,   // 40ms initial pause
    },
  },
};

export const STAGGER_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.48,
      ease: AMBATUBAZZ_EASE, // Smooth quadratic deceleration
    },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: {
      duration: 0.15,
      ease: [0.4, 0, 1, 1], // Rapid, discreet exit
    },
  },
};
```

---

## 2. Reusable React Components

```tsx
// Stagger.tsx
import { motion, type Variants } from 'framer-motion';
import React from 'react';

export function StaggerContainer({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={STAGGER_CONTAINER_VARIANTS}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={STAGGER_ITEM_VARIANTS}
      className={className}
    >
      {children}
    </motion.div>
  );
}
```

---

## 3. The 4 Golden Rules (Zero-Jitter Architecture)

### Rule 1: Coarse Blocks Only (Never Micro-Elements)
* **DO**: Wrap only high-level layout containers in `<StaggerItem>`:
  1. Stage 1: Page Header & Title
  2. Stage 2: Segmented Tabs or Filter Bar
  3. Stage 3: KPI Metrics or Stats Row
  4. Stage 4: Primary Content Surface (Table, 2-Column Split Pane, or Canvas)
* **NEVER**: Wrap individual chat bubbles, message rows, table cells, or dropdown items in `StaggerItem`. Staggering 20+ elements dynamically shifts parent container heights, causing scroll jumps and layout tremors.

### Rule 2: Anti-Shake Scrolling (No `scrollIntoView`)
When autoscrolling chat feeds or activity logs to the latest entry:
* **NEVER** use `element.scrollIntoView()`: in browsers, this scrolls **all** parent scrollable ancestors up to `window`, violently jerking the entire page down on mount.
* **ALWAYS** scroll the specific container directly:
  ```ts
  if (scrollContainerRef.current) {
    scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
  }
  ```

### Rule 3: Single-Mount Transition (No Mid-Cascade Unmounting)
* Handle initial cold loading via early return **before** the main return:
  ```tsx
  if (loading && items.length === 0) {
    return <PageLoader />;
  }
  ```
* Avoid wrapping the main JSX in conditional `{loading && <Loader />} {!loading && <Content />}` inside the same tree, as state flips re-mount and jerk the page.

### Rule 4: Preserving Full-Height Split Panes
To make child split-panes stretch to fill the screen without overflow bugs:
```tsx
<StaggerItem className="flex-1 min-h-0 flex flex-col">
  <div className="flex-1 flex flex-col md:grid md:grid-cols-12 min-h-0 h-full gap-4">
    {/* Master Column */}
    <div className="md:col-span-5 h-full overflow-hidden flex flex-col">...</div>
    {/* Detail Column */}
    <div className="md:col-span-7 h-full overflow-hidden flex flex-col">...</div>
  </div>
</StaggerItem>
```

---

## 4. Canonical Layout Patterns

### Pattern A: Data Table & Management View (4-Stage)
```tsx
<StaggerContainer className="flex flex-col flex-1 min-h-0 space-y-3.5 w-full h-full">
  {/* Stage 1: Page Header */}
  <StaggerItem>
    <PageHeader title="Incident Reports" subtitle="Review and triage incidents" />
  </StaggerItem>

  {/* Stage 2: Segmented Tabs */}
  <StaggerItem>
    <StatusTabs activeTab={tab} onTabChange={setTab} />
  </StaggerItem>

  {/* Stage 3: Filter Controls Bar */}
  <StaggerItem>
    <FiltersBar search={search} onSearch={setSearch} />
  </StaggerItem>

  {/* Stage 4: Data Table Card & Pagination */}
  <StaggerItem className="flex-1 min-h-0 flex flex-col">
    <TableCard reports={reports} />
  </StaggerItem>
</StaggerContainer>
```

### Pattern B: Master-Detail Split Pane (3-Stage)
```tsx
<StaggerContainer className="flex flex-col flex-1 min-h-0 space-y-3.5 w-full h-full">
  {/* Stage 1: Page Header */}
  <StaggerItem>
    <PageHeader title="Messenger Logs" />
  </StaggerItem>

  {/* Stage 2: Search & Filter Toolbar */}
  <StaggerItem>
    <FilterToolbar />
  </StaggerItem>

  {/* Stage 3: Split Pane (Conversations List + Chat Detail) */}
  <StaggerItem className="flex-1 min-h-0 flex flex-col">
    <div className="flex-1 grid grid-cols-12 gap-4 min-h-0 h-full">
      <div className="col-span-5 h-full overflow-y-auto">...</div>
      <div className="col-span-7 h-full overflow-hidden flex flex-col">...</div>
    </div>
  </StaggerItem>
</StaggerContainer>
```

### Pattern C: Dashboard & Analytics (3 to 5-Stage)
```tsx
<StaggerContainer className="space-y-6 w-full">
  {/* Stage 1: Header */}
  <StaggerItem>
    <DashboardHeader />
  </StaggerItem>

  {/* Stage 2: KPI Metrics Cards Row */}
  <StaggerItem>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Total" value={total} />
      <StatCard title="Review" value={review} />
      <StatCard title="Verified" value={verified} />
      <StatCard title="Urgent" value={urgent} />
    </div>
  </StaggerItem>

  {/* Stage 3: Main Visual Charts & Summary Table */}
  <StaggerItem>
    <div className="grid grid-cols-12 gap-5">
      <div className="col-span-8">...</div>
      <div className="col-span-4">...</div>
    </div>
  </StaggerItem>
</StaggerContainer>
```

### Pattern D: Map & Command Canvas (2 to 3-Stage)
```tsx
<StaggerContainer className="flex flex-col flex-1 min-h-0 gap-3.5 h-full">
  {/* Stage 1: Command Toolbar Capsule */}
  <StaggerItem className="shrink-0">
    <MapToolbar filters={filters} onFilterChange={setFilters} />
  </StaggerItem>

  {/* Stage 2: Map Canvas & Drawer Shell */}
  <StaggerItem className="flex-1 min-h-0 flex flex-row relative h-full">
    <MapCanvas />
  </StaggerItem>
</StaggerContainer>
```

### Pattern E: Notification Popover & Toasts
```tsx
// Dropdown Popover (Apple Deceleration, Staged Entrance)
<motion.div
  initial={{ opacity: 0, y: -12, scale: 0.98 }}
  animate={{ opacity: 1, y: 0, scale: 1 }}
  exit={{ opacity: 0, y: -8, scale: 0.98 }}
  transition={{ duration: 0.28, ease: AMBATUBAZZ_EASE }}
  className="rounded-2xl border backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 shadow-2xl"
>
  {/* Stage 1: Header */}
  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: 0.03, ease: AMBATUBAZZ_EASE }} />
  {/* Stage 2: Segmented Tabs */}
  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: 0.06, ease: AMBATUBAZZ_EASE }} />
  {/* Stage 3: Rows (Never use 'layout' in scroll containers; use pure opacity/subtle y elevation) */}
  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.24, delay: 0.09, ease: AMBATUBAZZ_EASE }} />
</motion.div>

// Toast Banner (Pure Vertical Rise, Zero Lateral Overshoot)
<motion.div
  initial={{ opacity: 0, y: 20, scale: 0.96 }}
  animate={{ opacity: 1, y: 0, scale: 1 }}
  exit={{ opacity: 0, y: 10, scale: 0.96 }}
  transition={{ duration: 0.32, ease: AMBATUBAZZ_EASE }}
  className="rounded-2xl shadow-xl backdrop-blur-2xl"
/>
```

---

## 5. Verification Checklist

When applying Ambatubazz Animation to any page:

1. [ ] **Coarse Count**: Exactly 2 to 4 `<StaggerItem>` wrappers exist per page.
2. [ ] **No Micro-Staggers**: Message bubbles, table rows, and list items do not have `y: 24` or stagger delay.
3. [ ] **Scroll Stability**: Chat logs or feeds autoscroll via `container.scrollTop = container.scrollHeight`, never `scrollIntoView()`.
4. [ ] **Clean Cold Load**: Initial loading renders via early return; background data refresh does not unmount `<StaggerContainer>`.
5. [ ] **Height Continuity**: Outer wrappers have `flex flex-col flex-1 min-h-0 h-full` so footer/bottom aligns evenly with application sidebar.
6. [ ] **Type & Build Check**: Run `npm run build` or `tsc -b` to guarantee 0 errors.

