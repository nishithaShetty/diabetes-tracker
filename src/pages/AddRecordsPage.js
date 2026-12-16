import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import "./AddRecordsPage.css";

const TAB_MEAL = "meal";
const TAB_EXERCISE = "exercise";
const TAB_WEIGHT = "weight";

const WEIGHT_UNITS = [
  { value: "lbs", label: "Pounds (lb)" },
  { value: "kg", label: "Kilograms (kg)" },
];

const BASE_MEAL_NAMES = [
  "Oatmeal",
  "Greek yogurt",
  "Chicken salad",
  "Brown rice bowl",
  "Salmon",
  "Scrambled eggs",
  "Whole wheat toast",
  "Apple",
  "Banana smoothie",
  "Pasta marinara",
  "Vegetable soup",
  "Turkey sandwich",
];

async function parseJsonResponse(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

function mealToTask(meal) {
  return {
    id: String(meal.foodId),
    title: meal.name,
    done: false,
    meal: {
      name: meal.name,
      calories: meal.calories,
      categories: Array.isArray(meal.categories) ? meal.categories : [],
      mealType: meal.mealType || "",
      date: meal.date,
      time: meal.time,
      notes: meal.notes || "",
    },
  };
}

function exerciseToTask(exercise, exerciseTypeOptions = []) {
  const type = exercise.type;
  const durationMinutes = exercise.durationMinutes;
  const typeLabel = referenceLabel(exerciseTypeOptions, type);
  return {
    id: String(exercise.exerciseId),
    title: `${typeLabel || "Exercise"} · ${durationMinutes} min`,
    done: false,
    exercise: {
      type,
      durationMinutes,
      date: exercise.date,
      time: exercise.time,
      notes: exercise.notes || "",
    },
  };
}

function weightToTask(weight) {
  const weightEntry = {
    unit: weight.unit,
    value: weight.value,
    date: weight.date,
  };
  return {
    id: String(weight.weightId),
    title: formatWeightPrimary(weightEntry),
    done: false,
    weightEntry,
  };
}

function referenceLabel(options, value) {
  if (value == null || value === "") return "";
  const id = String(value);
  return options.find((opt) => String(opt.referenceId) === id)?.name || value;
}

function formatCategoryList(values, options) {
  return values.map((v) => referenceLabel(options, v)).filter(Boolean).join(", ");
}

async function fetchAllReferenceOptions() {
  const res = await fetch("/api/references");
  const data = await parseJsonResponse(res);
  if (!res.ok) {
    throw new Error(data.error || "Could not load dropdown options");
  }
  const refs = data.references || {};
  return {
    foodCategories: refs.FOOD_CATEGORY || [],
    mealTypes: refs.MEAL_TYPE || [],
    exerciseTypes: refs.EXERCISE_TYPE || [],
  };
}

function localISODate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const VIEW_PERIOD_DAILY = "daily";
const VIEW_PERIOD_WEEKLY = "weekly";
const VIEW_PERIOD_MONTHLY = "monthly";
const VIEW_PERIOD_YEARLY = "yearly";
const VIEW_PERIOD_ALL = "all";

const VIEW_PERIOD_OPTIONS = [
  { value: VIEW_PERIOD_DAILY, label: "Daily" },
  { value: VIEW_PERIOD_WEEKLY, label: "Weekly" },
  { value: VIEW_PERIOD_MONTHLY, label: "Monthly" },
  { value: VIEW_PERIOD_YEARLY, label: "Yearly" },
  { value: VIEW_PERIOD_ALL, label: "All" },
];

function parseLocalISODate(iso) {
  if (!iso) return null;
  const parts = String(iso).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [y, mo, da] = parts;
  return new Date(y, mo - 1, da);
}

function startOfLocalWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function endOfLocalWeek(date) {
  const end = startOfLocalWeek(date);
  end.setDate(end.getDate() + 6);
  return end;
}

function matchesViewPeriod(isoDate, period, referenceDate = new Date()) {
  if (period === VIEW_PERIOD_ALL) return true;

  const date = parseLocalISODate(isoDate);
  if (!date) return false;

  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  if (period === VIEW_PERIOD_DAILY) {
    return (
      date.getFullYear() === ref.getFullYear() &&
      date.getMonth() === ref.getMonth() &&
      date.getDate() === ref.getDate()
    );
  }

  if (period === VIEW_PERIOD_WEEKLY) {
    return date >= startOfLocalWeek(ref) && date <= endOfLocalWeek(ref);
  }

  if (period === VIEW_PERIOD_MONTHLY) {
    return date.getFullYear() === ref.getFullYear() && date.getMonth() === ref.getMonth();
  }

  if (period === VIEW_PERIOD_YEARLY) {
    return date.getFullYear() === ref.getFullYear();
  }

  return true;
}

function mealTaskDate(task) {
  return task.meal?.date;
}

function exerciseTaskDate(task) {
  return task.exercise?.date;
}

function weightTaskDate(task) {
  return task.weightEntry?.date;
}

function formatMealDate(iso) {
  if (!iso) return "";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return iso;
  const [y, mo, da] = parts;
  return new Date(y, mo - 1, da).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime12Hour(value) {
  if (!value) return "";
  const text = String(value).trim();
  const match = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return text;

  let hours = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hours)) return text;

  const period = hours >= 12 ? "PM" : "AM";
  hours %= 12;
  if (hours === 0) hours = 12;

  return `${hours}:${minutes} ${period}`;
}

function formatWeightPrimary(w) {
  if (!w) return "";
  const suffix = w.unit === "kg" ? "kg" : "lb";
  return `${w.value} ${suffix}`;
}

function truncateText(text, max = 48) {
  if (!text) return "—";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconExport() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TableRowActions({ label, onEdit, onDelete }) {
  return (
    <td className="add-records__table-actions">
      <div className="add-records__row-actions">
        <button
          type="button"
          className="add-records__icon-btn"
          onClick={onEdit}
          aria-label={`Edit ${label}`}
        >
          <IconEdit />
        </button>
        <button
          type="button"
          className="add-records__icon-btn add-records__icon-btn--danger"
          onClick={onDelete}
          aria-label={`Delete ${label}`}
        >
          <IconDelete />
        </button>
      </div>
    </td>
  );
}

function renderTableStatus({ loading, loadingText, error, emptyText, hasRows }) {
  if (loading) {
    return <p className="add-records__table-status">{loadingText}</p>;
  }
  if (error) {
    return (
      <p className="add-records__table-status add-records__table-status--error" role="alert">
        {error}
      </p>
    );
  }
  if (!hasRows) {
    return <p className="add-records__table-status">{emptyText}</p>;
  }
  return null;
}

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50];

function buildPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result = [];

  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(page);
  });

  return result;
}

function usePagination(items, initialPageSize = 10, resetKey = "") {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    setPage(1);
  }, [items.length, pageSize, resetKey]);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  const rangeStart = totalItems === 0 ? 0 : start + 1;
  const rangeEnd = Math.min(start + pageSize, totalItems);

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    pageItems,
    totalItems,
    totalPages,
    rangeStart,
    rangeEnd,
  };
}

function TablePagination({
  page,
  totalPages,
  pageSize,
  setPage,
  setPageSize,
  rangeStart,
  rangeEnd,
  totalItems,
}) {
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="add-records__pagination">
      <span className="add-records__pagination-range">
        {rangeStart}-{rangeEnd} of {totalItems}
      </span>
      <div className="add-records__pagination-controls">
        <label className="add-records__pagination-size">
          <span>Rows per page</span>
          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <div className="add-records__pagination-pages" aria-label="Pagination">
          <button
            type="button"
            className="add-records__pagination-btn"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            aria-label="Previous page"
          >
            ‹
          </button>
          {pageNumbers.map((pageNumber, index) =>
            pageNumber === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="add-records__pagination-ellipsis">
                …
              </span>
            ) : (
              <button
                key={pageNumber}
                type="button"
                className={`add-records__pagination-btn${
                  pageNumber === page ? " is-active" : ""
                }`}
                onClick={() => setPage(pageNumber)}
                aria-current={pageNumber === page ? "page" : undefined}
              >
                {pageNumber}
              </button>
            )
          )}
          <button
            type="button"
            className="add-records__pagination-btn"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            aria-label="Next page"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

function normalizeSearch(text) {
  return String(text ?? "").trim().toLowerCase();
}

function matchesSearchQuery(query, values) {
  const q = normalizeSearch(query);
  if (!q) return true;
  return values.some((value) => normalizeSearch(value).includes(q));
}

function escapeCsvCell(value) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function downloadCsv(filename, headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function PanelToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  viewPeriod,
  onViewPeriodChange,
  onExport,
  exportDisabled = false,
  onAdd,
  addLabel,
}) {
  return (
    <div className="add-records__panel-actions">
      <label className="add-records__search">
        <span className="add-records__search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="add-records__search-input"
          aria-label={searchPlaceholder}
        />
      </label>
      <div className="add-records__panel-actions-group">
        <label className="add-records__view-period">
          <select
            value={viewPeriod}
            onChange={(e) => onViewPeriodChange(e.target.value)}
            aria-label="Time range"
          >
            {VIEW_PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="add-records__toolbar-icon-btn"
          onClick={onExport}
          disabled={exportDisabled}
          aria-label="Export CSV"
          title="Export CSV"
        >
          <IconExport />
        </button>
        <button
          type="button"
          className="add-records__toolbar-icon-btn add-records__toolbar-icon-btn--primary"
          onClick={onAdd}
          aria-label={addLabel}
          title={addLabel}
        >
          <IconPlus />
        </button>
      </div>
    </div>
  );
}

function TableCard({ title, children }) {
  return (
    <div className="add-records__table-card">
      <div className="add-records__table-card-head">
        <h2 className="add-records__table-card-title">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function MealsDataTable({
  title,
  meals,
  loading,
  error,
  onEdit,
  onDelete,
  mealTypeOptions,
  foodCategoryOptions,
  viewPeriod,
  searchQuery,
  onExportReady,
}) {

  const periodMeals = useMemo(() => {
    if (viewPeriod === VIEW_PERIOD_ALL) return meals;
    return meals.filter((task) => matchesViewPeriod(mealTaskDate(task), viewPeriod));
  }, [meals, viewPeriod]);

  const filteredMeals = useMemo(() => {
    return periodMeals.filter((task) => {
      const m = task.meal;
      if (!m) return false;
      return matchesSearchQuery(searchQuery, [
        m.name,
        referenceLabel(mealTypeOptions, m.mealType),
        formatCategoryList(m.categories || [], foodCategoryOptions),
        m.date ? formatMealDate(m.date) : "",
        m.time ? formatTime12Hour(m.time) : "",
        m.calories != null ? String(m.calories) : "",
        m.notes,
      ]);
    });
  }, [periodMeals, searchQuery, mealTypeOptions, foodCategoryOptions]);

  const pagination = usePagination(filteredMeals, 10, `${searchQuery}:${viewPeriod}`);

  const handleExport = useCallback(() => {
    const headers = [
      "Name",
      "Food category",
      "Nutrient category",
      "Date",
      "Time",
      "Calories",
      "Notes",
    ];
    const rows = filteredMeals
      .map((task) => {
        const m = task.meal;
        if (!m) return null;
        return [
          m.name,
          referenceLabel(mealTypeOptions, m.mealType),
          formatCategoryList(m.categories || [], foodCategoryOptions),
          m.date ? formatMealDate(m.date) : "",
          m.time ? formatTime12Hour(m.time) : "",
          m.calories ?? "",
          m.notes || "",
        ];
      })
      .filter(Boolean);
    downloadCsv("meals.csv", headers, rows);
  }, [filteredMeals, mealTypeOptions, foodCategoryOptions]);

  useEffect(() => {
    if (loading || error || meals.length === 0) {
      onExportReady?.({ export: () => {}, exportDisabled: true });
      return;
    }
    onExportReady?.({
      export: handleExport,
      exportDisabled: filteredMeals.length === 0,
    });
  }, [loading, error, meals.length, filteredMeals, handleExport, onExportReady]);

  const status = renderTableStatus({
    loading,
    loadingText: "Loading meals…",
    error,
    emptyText: "No meals yet. Use the button above to add one.",
    hasRows: meals.length > 0,
  });
  if (status) {
    return <TableCard title={title}>{status}</TableCard>;
  }

  return (
    <TableCard title={title}>
      {filteredMeals.length === 0 ? (
        <p className="add-records__table-status add-records__table-status--inset">
          {periodMeals.length === 0 && viewPeriod !== VIEW_PERIOD_ALL
            ? "No meals in this period."
            : "No meals match your search."}
        </p>
      ) : (
        <>
      <div className="add-records__table-wrap">
        <table className="add-records__table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Food category</th>
              <th scope="col">Nutrient category</th>
              <th scope="col">Date</th>
              <th scope="col">Time</th>
              <th scope="col">Calories</th>
              <th scope="col">Notes</th>
              <th scope="col" className="add-records__table-actions-head">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((task) => {
            const m = task.meal;
            if (!m) return null;
            return (
              <tr key={task.id} className="add-records__table-row">
                <td>
                  <button
                    type="button"
                    className="add-records__table-link"
                    onClick={() => onEdit(task)}
                  >
                    {m.name}
                  </button>
                </td>
                <td>{m.mealType ? referenceLabel(mealTypeOptions, m.mealType) : "—"}</td>
                <td>
                  {m.categories?.length
                    ? formatCategoryList(m.categories, foodCategoryOptions)
                    : "—"}
                </td>
                <td>{m.date ? formatMealDate(m.date) : "—"}</td>
                <td>{m.time ? formatTime12Hour(m.time) : "—"}</td>
                <td>{m.calories != null ? `${m.calories} kcal` : "—"}</td>
                <td className="add-records__table-notes">{truncateText(m.notes)}</td>
                <TableRowActions
                  label={m.name}
                  onEdit={() => onEdit(task)}
                  onDelete={() => onDelete(task.id)}
                />
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <TablePagination {...pagination} />
        </>
      )}
    </TableCard>
  );
}

function ExercisesDataTable({
  title,
  exercises,
  loading,
  error,
  onEdit,
  onDelete,
  exerciseTypeOptions,
  viewPeriod,
  searchQuery,
  onExportReady,
}) {

  const periodExercises = useMemo(() => {
    if (viewPeriod === VIEW_PERIOD_ALL) return exercises;
    return exercises.filter((task) => matchesViewPeriod(exerciseTaskDate(task), viewPeriod));
  }, [exercises, viewPeriod]);

  const filteredExercises = useMemo(() => {
    return periodExercises.filter((task) => {
      const x = task.exercise;
      if (!x) return false;
      const typeLabel = referenceLabel(exerciseTypeOptions, x.type);
      return matchesSearchQuery(searchQuery, [
        typeLabel,
        x.durationMinutes != null ? String(x.durationMinutes) : "",
        x.date ? formatMealDate(x.date) : "",
        x.time ? formatTime12Hour(x.time) : "",
        x.notes,
      ]);
    });
  }, [periodExercises, searchQuery, exerciseTypeOptions]);

  const pagination = usePagination(filteredExercises, 10, `${searchQuery}:${viewPeriod}`);

  const handleExport = useCallback(() => {
    const headers = ["Type", "Duration (min)", "Date", "Time", "Notes"];
    const rows = filteredExercises
      .map((task) => {
        const x = task.exercise;
        if (!x) return null;
        return [
          referenceLabel(exerciseTypeOptions, x.type),
          x.durationMinutes ?? "",
          x.date ? formatMealDate(x.date) : "",
          x.time ? formatTime12Hour(x.time) : "",
          x.notes || "",
        ];
      })
      .filter(Boolean);
    downloadCsv("exercises.csv", headers, rows);
  }, [filteredExercises, exerciseTypeOptions]);

  useEffect(() => {
    if (loading || error || exercises.length === 0) {
      onExportReady?.({ export: () => {}, exportDisabled: true });
      return;
    }
    onExportReady?.({
      export: handleExport,
      exportDisabled: filteredExercises.length === 0,
    });
  }, [loading, error, exercises.length, filteredExercises, handleExport, onExportReady]);

  const status = renderTableStatus({
    loading,
    loadingText: "Loading exercises…",
    error,
    emptyText: "No exercises yet. Use the button above to add one.",
    hasRows: exercises.length > 0,
  });
  if (status) {
    return <TableCard title={title}>{status}</TableCard>;
  }

  return (
    <TableCard title={title}>
      {filteredExercises.length === 0 ? (
        <p className="add-records__table-status add-records__table-status--inset">
          {periodExercises.length === 0 && viewPeriod !== VIEW_PERIOD_ALL
            ? "No exercises in this period."
            : "No exercises match your search."}
        </p>
      ) : (
        <>
      <div className="add-records__table-wrap">
        <table className="add-records__table">
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Duration</th>
              <th scope="col">Date</th>
              <th scope="col">Time</th>
              <th scope="col">Notes</th>
              <th scope="col" className="add-records__table-actions-head">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((task) => {
            const x = task.exercise;
            if (!x) return null;
            const typeLabel = referenceLabel(exerciseTypeOptions, x.type);
            const label = `${typeLabel || "Exercise"} · ${x.durationMinutes} min`;
            return (
              <tr key={task.id} className="add-records__table-row">
                <td>
                  <button
                    type="button"
                    className="add-records__table-link"
                    onClick={() => onEdit(task)}
                  >
                    {typeLabel || "—"}
                  </button>
                </td>
                <td>{x.durationMinutes != null ? `${x.durationMinutes} min` : "—"}</td>
                <td>{x.date ? formatMealDate(x.date) : "—"}</td>
                <td>{x.time ? formatTime12Hour(x.time) : "—"}</td>
                <td className="add-records__table-notes">{truncateText(x.notes)}</td>
                <TableRowActions
                  label={label}
                  onEdit={() => onEdit(task)}
                  onDelete={() => onDelete(task.id)}
                />
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <TablePagination {...pagination} />
        </>
      )}
    </TableCard>
  );
}

function WeightsDataTable({
  title,
  weights,
  loading,
  error,
  onEdit,
  onDelete,
  viewPeriod,
  searchQuery,
  onExportReady,
}) {

  const periodWeights = useMemo(() => {
    if (viewPeriod === VIEW_PERIOD_ALL) return weights;
    return weights.filter((task) => matchesViewPeriod(weightTaskDate(task), viewPeriod));
  }, [weights, viewPeriod]);

  const filteredWeights = useMemo(() => {
    return periodWeights.filter((task) => {
      const w = task.weightEntry;
      if (!w) return false;
      return matchesSearchQuery(searchQuery, [
        w.value != null ? String(w.value) : "",
        w.unit === "kg" ? "kg" : "lb",
        w.date ? formatMealDate(w.date) : "",
      ]);
    });
  }, [periodWeights, searchQuery]);

  const pagination = usePagination(filteredWeights, 10, `${searchQuery}:${viewPeriod}`);

  const handleExport = useCallback(() => {
    const headers = ["Weight", "Unit", "Date"];
    const rows = filteredWeights
      .map((task) => {
        const w = task.weightEntry;
        if (!w) return null;
        return [
          w.value ?? "",
          w.unit === "kg" ? "kg" : "lb",
          w.date ? formatMealDate(w.date) : "",
        ];
      })
      .filter(Boolean);
    downloadCsv("weights.csv", headers, rows);
  }, [filteredWeights]);

  useEffect(() => {
    if (loading || error || weights.length === 0) {
      onExportReady?.({ export: () => {}, exportDisabled: true });
      return;
    }
    onExportReady?.({
      export: handleExport,
      exportDisabled: filteredWeights.length === 0,
    });
  }, [loading, error, weights.length, filteredWeights, handleExport, onExportReady]);

  const status = renderTableStatus({
    loading,
    loadingText: "Loading weight entries…",
    error,
    emptyText: "No weight entries yet. Use the button above to log one.",
    hasRows: weights.length > 0,
  });
  if (status) {
    return <TableCard title={title}>{status}</TableCard>;
  }

  return (
    <TableCard title={title}>
      {filteredWeights.length === 0 ? (
        <p className="add-records__table-status add-records__table-status--inset">
          {periodWeights.length === 0 && viewPeriod !== VIEW_PERIOD_ALL
            ? "No weight entries in this period."
            : "No weight entries match your search."}
        </p>
      ) : (
        <>
      <div className="add-records__table-wrap">
        <table className="add-records__table">
          <thead>
            <tr>
              <th scope="col">Weight</th>
              <th scope="col">Unit</th>
              <th scope="col">Date</th>
              <th scope="col" className="add-records__table-actions-head">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pagination.pageItems.map((task) => {
              const w = task.weightEntry;
              if (!w) return null;
              const label = formatWeightPrimary(w);
              return (
                <tr key={task.id} className="add-records__table-row">
                  <td>
                    <button
                      type="button"
                      className="add-records__table-link"
                      onClick={() => onEdit(task)}
                    >
                      {w.value}
                    </button>
                  </td>
                  <td>{w.unit === "kg" ? "kg" : "lb"}</td>
                  <td>{w.date ? formatMealDate(w.date) : "—"}</td>
                  <TableRowActions
                    label={label}
                    onEdit={() => onEdit(task)}
                    onDelete={() => onDelete(task.id)}
                  />
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <TablePagination {...pagination} />
        </>
      )}
    </TableCard>
  );
}

export default function AddRecordsPage({ user }) {
  const userId = user?.userId;
  const [tab, setTab] = useState(TAB_MEAL);
  const [viewPeriod, setViewPeriod] = useState(VIEW_PERIOD_ALL);
  const [mealTasks, setMealTasks] = useState([]);
  const [mealsLoading, setMealsLoading] = useState(true);
  const [mealsError, setMealsError] = useState("");
  const [mealSaving, setMealSaving] = useState(false);
  const [exerciseTasks, setExerciseTasks] = useState([]);
  const [exercisesLoading, setExercisesLoading] = useState(true);
  const [exercisesError, setExercisesError] = useState("");
  const [exerciseSaving, setExerciseSaving] = useState(false);
  const [weightTasks, setWeightTasks] = useState([]);
  const [weightsLoading, setWeightsLoading] = useState(true);
  const [weightsError, setWeightsError] = useState("");
  const [weightSaving, setWeightSaving] = useState(false);
  const [mealNamePool, setMealNamePool] = useState(() => [...BASE_MEAL_NAMES]);
  const [foodCategoryOptions, setFoodCategoryOptions] = useState([]);
  const [mealTypeOptions, setMealTypeOptions] = useState([]);
  const [exerciseTypeOptions, setExerciseTypeOptions] = useState([]);
  const [referencesLoading, setReferencesLoading] = useState(true);
  const [referencesError, setReferencesError] = useState("");

  const loadReferenceOptions = useCallback(async () => {
    setReferencesLoading(true);
    setReferencesError("");
    try {
      const { foodCategories, mealTypes, exerciseTypes } = await fetchAllReferenceOptions();
      setFoodCategoryOptions(foodCategories);
      setMealTypeOptions(mealTypes);
      setExerciseTypeOptions(exerciseTypes);
    } catch (err) {
      setReferencesError(err.message || "Failed to load dropdown options");
    } finally {
      setReferencesLoading(false);
    }
  }, []);

  const [mealDialogOpen, setMealDialogOpen] = useState(false);
  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [mealWeight, setMealWeight] = useState("");
  const [mealCategories, setMealCategories] = useState([]);
  const [mealType, setMealType] = useState("");
  const [mealDate, setMealDate] = useState("");
  const [mealTime, setMealTime] = useState("");
  const [mealNotes, setMealNotes] = useState("");
  const [mealFormError, setMealFormError] = useState("");

  const [exerciseDialogOpen, setExerciseDialogOpen] = useState(false);
  const [exType, setExType] = useState("");
  const [exDuration, setExDuration] = useState("");
  const [exDate, setExDate] = useState("");
  const [exTime, setExTime] = useState("");
  const [exNotes, setExNotes] = useState("");
  const [exFormError, setExFormError] = useState("");

  const [weightDialogOpen, setWeightDialogOpen] = useState(false);
  const [wtUnit, setWtUnit] = useState("lbs");
  const [wtValue, setWtValue] = useState("");
  const [wtDate, setWtDate] = useState("");
  const [wtFormError, setWtFormError] = useState("");

  const [editingMealId, setEditingMealId] = useState(null);
  const [editingExerciseId, setEditingExerciseId] = useState(null);
  const [editingWeightId, setEditingWeightId] = useState(null);

  const dialogTitleId = useId();
  const exerciseDialogTitleId = useId();
  const weightDialogTitleId = useId();
  const nameInputRef = useRef(null);
  const exerciseTypeRef = useRef(null);
  const weightUnitRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportDisabled, setExportDisabled] = useState(true);
  const exportHandlerRef = useRef(() => {});

  const addLabel =
    tab === TAB_MEAL ? "Add Meal" : tab === TAB_EXERCISE ? "Add Exercise" : "Log weight";
  const heading = useMemo(() => {
    if (tab === TAB_MEAL) return "Meals";
    if (tab === TAB_EXERCISE) return "Exercises";
    return "Weight";
  }, [tab]);

  const searchPlaceholder = useMemo(() => {
    if (tab === TAB_MEAL) return "Search in meals table";
    if (tab === TAB_EXERCISE) return "Search in exercises table";
    return "Search in weight table";
  }, [tab]);

  useEffect(() => {
    setSearchQuery("");
    setExportDisabled(true);
    exportHandlerRef.current = () => {};
  }, [tab]);

  const handleExportReady = useCallback(({ export: exportFn, exportDisabled: disabled }) => {
    exportHandlerRef.current = exportFn;
    setExportDisabled(disabled);
  }, []);

  const handleExport = useCallback(() => {
    exportHandlerRef.current();
  }, []);

  const anyDialogOpen = mealDialogOpen || exerciseDialogOpen || weightDialogOpen;

  const resetMealForm = useCallback(() => {
    setMealName("");
    setMealCalories("");
    setMealWeight("");
    setMealCategories([]);
    setMealType("");
    setMealDate(localISODate());
    setMealTime("");
    setMealNotes("");
    setMealFormError("");
  }, []);

  const resetExerciseForm = useCallback(() => {
    setExType("");
    setExDuration("");
    setExDate(localISODate());
    setExTime("");
    setExNotes("");
    setExFormError("");
  }, []);

  const openMealDialog = useCallback(() => {
    setEditingMealId(null);
    resetMealForm();
    setMealDialogOpen(true);
  }, [resetMealForm]);

  const closeMealDialog = useCallback(() => {
    setMealDialogOpen(false);
    setEditingMealId(null);
    resetMealForm();
  }, [resetMealForm]);

  function openMealForEdit(task) {
    const m = task.meal;
    if (!m) return;
    setEditingMealId(task.id);
    setMealName(m.name || "");
    setMealCalories(m.calories != null && !Number.isNaN(m.calories) ? String(m.calories) : "");
    setMealWeight(m.weight != null && !Number.isNaN(m.weight) ? String(m.weight) : "");
    setMealCategories(Array.isArray(m.categories) ? [...m.categories] : []);
    setMealType(m.mealType || "");
    setMealDate(m.date || localISODate());
    setMealTime(m.time || "");
    setMealNotes(m.notes || "");
    setMealFormError("");
    setMealDialogOpen(true);
  }

  const openExerciseDialog = useCallback(() => {
    setEditingExerciseId(null);
    resetExerciseForm();
    setExerciseDialogOpen(true);
  }, [resetExerciseForm]);

  const closeExerciseDialog = useCallback(() => {
    setExerciseDialogOpen(false);
    setEditingExerciseId(null);
    resetExerciseForm();
  }, [resetExerciseForm]);

  function openExerciseForEdit(task) {
    const x = task.exercise;
    if (!x) return;
    setEditingExerciseId(task.id);
    setExType(x.type || "");
    setExDuration(x.durationMinutes != null && !Number.isNaN(x.durationMinutes) ? String(x.durationMinutes) : "");
    setExDate(x.date || localISODate());
    setExTime(x.time || "");
    setExNotes(x.notes || "");
    setExFormError("");
    setExerciseDialogOpen(true);
  }

  const resetWeightForm = useCallback(() => {
    setWtUnit("lbs");
    setWtValue("");
    setWtDate(localISODate());
    setWtFormError("");
  }, []);

  const openWeightDialog = useCallback(() => {
    setEditingWeightId(null);
    resetWeightForm();
    setWeightDialogOpen(true);
  }, [resetWeightForm]);

  const closeWeightDialog = useCallback(() => {
    setWeightDialogOpen(false);
    setEditingWeightId(null);
    resetWeightForm();
  }, [resetWeightForm]);

  function openWeightForEdit(task) {
    const w = task.weightEntry;
    if (!w) return;
    setEditingWeightId(task.id);
    setWtUnit(w.unit === "kg" ? "kg" : "lbs");
    setWtValue(w.value != null && !Number.isNaN(w.value) ? String(w.value) : "");
    setWtDate(w.date || localISODate());
    setWtFormError("");
    setWeightDialogOpen(true);
  }

  useEffect(() => {
    loadReferenceOptions();
  }, [loadReferenceOptions]);

  useEffect(() => {
    if (!mealDialogOpen) return;
    if (!referencesLoading && mealTypeOptions.length === 0 && foodCategoryOptions.length === 0) {
      loadReferenceOptions();
    }
  }, [
    mealDialogOpen,
    referencesLoading,
    mealTypeOptions.length,
    foodCategoryOptions.length,
    loadReferenceOptions,
  ]);

  useEffect(() => {
    if (!userId) {
      setMealsLoading(false);
      setMealsError("Sign in to view and save meals.");
      return undefined;
    }

    let cancelled = false;
    setMealsLoading(true);
    setMealsError("");

    Promise.all([
      fetch(`/api/meals?userId=${encodeURIComponent(userId)}`).then(async (res) => {
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not load meals");
        return data.meals || [];
      }),
      fetch(`/api/meals/names?userId=${encodeURIComponent(userId)}`).then(async (res) => {
        const data = await parseJsonResponse(res);
        if (!res.ok) return [];
        return data.names || [];
      }),
    ])
      .then(([meals, names]) => {
        if (cancelled) return;
        setMealTasks(meals.map(mealToTask));
        const merged = [...BASE_MEAL_NAMES];
        names.forEach((name) => {
          if (!merged.some((n) => n.toLowerCase() === name.toLowerCase())) {
            merged.push(name);
          }
        });
        setMealNamePool(merged);
      })
      .catch((err) => {
        if (!cancelled) setMealsError(err.message || "Failed to load meals");
      })
      .finally(() => {
        if (!cancelled) setMealsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      setExercisesLoading(false);
      setExercisesError("Sign in to view and save exercises.");
      return undefined;
    }

    let cancelled = false;
    setExercisesLoading(true);
    setExercisesError("");

    fetch(`/api/exercises?userId=${encodeURIComponent(userId)}`)
      .then(async (res) => {
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not load exercises");
        return data.exercises || [];
      })
      .then((exercises) => {
        if (cancelled) return;
        setExerciseTasks(exercises.map((e) => exerciseToTask(e, exerciseTypeOptions)));
      })
      .catch((err) => {
        if (!cancelled) setExercisesError(err.message || "Failed to load exercises");
      })
      .finally(() => {
        if (!cancelled) setExercisesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, exerciseTypeOptions]);

  useEffect(() => {
    if (!userId) {
      setWeightsLoading(false);
      setWeightsError("Sign in to view and save weight entries.");
      return undefined;
    }

    let cancelled = false;
    setWeightsLoading(true);
    setWeightsError("");

    fetch(`/api/weights?userId=${encodeURIComponent(userId)}`)
      .then(async (res) => {
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not load weight entries");
        return data.weights || [];
      })
      .then((weights) => {
        if (cancelled) return;
        setWeightTasks(weights.map(weightToTask));
      })
      .catch((err) => {
        if (!cancelled) setWeightsError(err.message || "Failed to load weight entries");
      })
      .finally(() => {
        if (!cancelled) setWeightsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!mealDialogOpen) return;
    const t = window.setTimeout(() => nameInputRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [mealDialogOpen]);

  useEffect(() => {
    if (!exerciseDialogOpen) return;
    const t = window.setTimeout(() => exerciseTypeRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [exerciseDialogOpen]);

  useEffect(() => {
    if (!weightDialogOpen) return;
    const t = window.setTimeout(() => weightUnitRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [weightDialogOpen]);

  useEffect(() => {
    if (!anyDialogOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyDialogOpen]);

  useEffect(() => {
    if (!anyDialogOpen) return;
    function onKey(e) {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (mealDialogOpen) closeMealDialog();
      else if (exerciseDialogOpen) closeExerciseDialog();
      else if (weightDialogOpen) closeWeightDialog();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    anyDialogOpen,
    mealDialogOpen,
    exerciseDialogOpen,
    weightDialogOpen,
    closeMealDialog,
    closeExerciseDialog,
    closeWeightDialog,
  ]);

  function handleAdd() {
    if (tab === TAB_MEAL) {
      openMealDialog();
      return;
    }
    if (tab === TAB_EXERCISE) {
      openExerciseDialog();
      return;
    }
    openWeightDialog();
  }

  function toggleCategory(value) {
    setMealCategories((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
    );
  }

  async function submitMeal(e) {
    e.preventDefault();
    if (!userId) {
      setMealFormError("Sign in to save meals.");
      return;
    }

    const name = mealName.trim();
    const cal = mealCalories.trim();
    const date = mealDate.trim();
    const time = mealTime.trim();

    if (!name) {
      setMealFormError("Name is required.");
      return;
    }
    if (cal === "" || Number.isNaN(Number(cal)) || Number(cal) < 0) {
      setMealFormError("Estimated calories must be a valid number.");
      return;
    }
    if (!date) {
      setMealFormError("Date is required.");
      return;
    }
    if (!time) {
      setMealFormError("Time is required.");
      return;
    }
    if (!mealType) {
      setMealFormError("Food category is required.");
      return;
    }

    const notes = mealNotes.trim();

    const mealPayload = {
      userId,
      name,
      calories: Number(cal),
      categories: [...mealCategories],
      mealType,
      date,
      time,
      notes,
    };

    setMealSaving(true);
    setMealFormError("");

    try {
      const isEdit = Boolean(editingMealId);
      const url = isEdit ? `/api/meals/${editingMealId}` : "/api/meals";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mealPayload),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) throw new Error(data.error || "Could not save meal");

      const task = mealToTask(data.meal);
      if (isEdit) {
        setMealTasks((prev) => prev.map((t) => (t.id === editingMealId ? { ...task, done: t.done } : t)));
      } else {
        setMealTasks((prev) => [...prev, task]);
        setMealNamePool((pool) =>
          pool.some((n) => n.toLowerCase() === name.toLowerCase()) ? pool : [...pool, name]
        );
      }

      closeMealDialog();
    } catch (err) {
      setMealFormError(err.message || "Could not save meal");
    } finally {
      setMealSaving(false);
    }
  }

  async function submitExercise(e) {
    e.preventDefault();
    if (!userId) {
      setExFormError("Sign in to save exercises.");
      return;
    }

    const date = exDate.trim();
    const time = exTime.trim();
    const dur = exDuration.trim();
    const notes = exNotes.trim();

    if (!exType) {
      setExFormError("Type is required.");
      return;
    }
    if (dur === "" || Number.isNaN(Number(dur)) || Number(dur) <= 0) {
      setExFormError("Duration must be a positive number (minutes).");
      return;
    }
    if (!date) {
      setExFormError("Date is required.");
      return;
    }
    if (!time) {
      setExFormError("Time is required.");
      return;
    }

    const exercisePayload = {
      userId,
      type: exType,
      durationMinutes: Number(dur),
      date,
      time,
      notes,
    };

    setExerciseSaving(true);
    setExFormError("");

    try {
      const isEdit = Boolean(editingExerciseId);
      const url = isEdit ? `/api/exercises/${editingExerciseId}` : "/api/exercises";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(exercisePayload),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) throw new Error(data.error || "Could not save exercise");

      const task = exerciseToTask(data.exercise, exerciseTypeOptions);
      if (isEdit) {
        setExerciseTasks((prev) =>
          prev.map((t) => (t.id === editingExerciseId ? { ...task, done: t.done } : t))
        );
      } else {
        setExerciseTasks((prev) => [...prev, task]);
      }

      closeExerciseDialog();
    } catch (err) {
      setExFormError(err.message || "Could not save exercise");
    } finally {
      setExerciseSaving(false);
    }
  }

  async function submitWeight(e) {
    e.preventDefault();
    if (!userId) {
      setWtFormError("Sign in to save weight entries.");
      return;
    }

    const date = wtDate.trim();
    const raw = wtValue.trim();
    const unit = wtUnit === "kg" ? "kg" : "lbs";

    if (!date) {
      setWtFormError("Date is required.");
      return;
    }
    if (raw === "" || Number.isNaN(Number(raw)) || Number(raw) <= 0) {
      setWtFormError("Enter a valid weight greater than zero.");
      return;
    }

    const weightPayload = {
      userId,
      unit,
      value: Number(raw),
      date,
    };

    setWeightSaving(true);
    setWtFormError("");

    try {
      const isEdit = Boolean(editingWeightId);
      const url = isEdit ? `/api/weights/${editingWeightId}` : "/api/weights";
      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(weightPayload),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) throw new Error(data.error || "Could not save weight entry");

      const task = weightToTask(data.weight);
      if (isEdit) {
        setWeightTasks((prev) =>
          prev.map((t) => (t.id === editingWeightId ? { ...task, done: t.done } : t))
        );
      } else {
        setWeightTasks((prev) => [...prev, task]);
      }

      closeWeightDialog();
    } catch (err) {
      setWtFormError(err.message || "Could not save weight entry");
    } finally {
      setWeightSaving(false);
    }
  }

  async function removeTask(id) {
    if (tab === TAB_MEAL) {
      if (!userId) return;
      const prev = mealTasks;
      setMealTasks((tasks) => tasks.filter((t) => t.id !== id));
      try {
        const res = await fetch(
          `/api/meals/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`,
          { method: "DELETE" }
        );
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not delete meal");
      } catch (err) {
        setMealTasks(prev);
        setMealsError(err.message || "Could not delete meal");
      }
      return;
    }

    if (tab === TAB_EXERCISE) {
      if (!userId) return;
      const prev = exerciseTasks;
      setExerciseTasks((tasks) => tasks.filter((t) => t.id !== id));
      try {
        const res = await fetch(
          `/api/exercises/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`,
          { method: "DELETE" }
        );
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not delete exercise");
      } catch (err) {
        setExerciseTasks(prev);
        setExercisesError(err.message || "Could not delete exercise");
      }
      return;
    }

    if (tab === TAB_WEIGHT) {
      if (!userId) return;
      const prev = weightTasks;
      setWeightTasks((tasks) => tasks.filter((t) => t.id !== id));
      try {
        const res = await fetch(
          `/api/weights/${encodeURIComponent(id)}?userId=${encodeURIComponent(userId)}`,
          { method: "DELETE" }
        );
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || "Could not delete weight entry");
      } catch (err) {
        setWeightTasks(prev);
        setWeightsError(err.message || "Could not delete weight entry");
      }
      return;
    }
  }

  return (
    <div className="add-records add-records--wide">
      {referencesError && !mealDialogOpen ? (
        <p className="add-records__references-error" role="alert">
          {referencesError}
        </p>
      ) : null}
      <div className="add-records__shell">
      <div className="add-records__tabs" role="tablist" aria-label="Record type">
        <button
          type="button"
          role="tab"
          id="tab-meal"
          aria-selected={tab === TAB_MEAL}
          aria-controls="panel-meal"
          className={`add-records__tab${tab === TAB_MEAL ? " is-active" : ""}`}
          onClick={() => setTab(TAB_MEAL)}
        >
          Meal
        </button>
        <button
          type="button"
          role="tab"
          id="tab-exercise"
          aria-selected={tab === TAB_EXERCISE}
          aria-controls="panel-exercise"
          className={`add-records__tab${tab === TAB_EXERCISE ? " is-active" : ""}`}
          onClick={() => setTab(TAB_EXERCISE)}
        >
          Exercises
        </button>
        <button
          type="button"
          role="tab"
          id="tab-weight"
          aria-selected={tab === TAB_WEIGHT}
          aria-controls="panel-weight"
          className={`add-records__tab${tab === TAB_WEIGHT ? " is-active" : ""}`}
          onClick={() => setTab(TAB_WEIGHT)}
        >
          Weight
        </button>
      </div>

      <div
        role="tabpanel"
        id={
          tab === TAB_MEAL ? "panel-meal" : tab === TAB_EXERCISE ? "panel-exercise" : "panel-weight"
        }
        aria-labelledby={
          tab === TAB_MEAL ? "tab-meal" : tab === TAB_EXERCISE ? "tab-exercise" : "tab-weight"
        }
        className="add-records__panel"
      >
        <div className="add-records__panel-head">
          <PanelToolbar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={searchPlaceholder}
            viewPeriod={viewPeriod}
            onViewPeriodChange={setViewPeriod}
            onExport={handleExport}
            exportDisabled={exportDisabled}
            onAdd={handleAdd}
            addLabel={addLabel}
          />
        </div>

        {tab === TAB_MEAL ? (
          <MealsDataTable
            title={heading}
            meals={mealTasks}
            loading={mealsLoading}
            error={mealsError}
            onEdit={openMealForEdit}
            onDelete={removeTask}
            mealTypeOptions={mealTypeOptions}
            foodCategoryOptions={foodCategoryOptions}
            viewPeriod={viewPeriod}
            searchQuery={searchQuery}
            onExportReady={handleExportReady}
          />
        ) : null}

        {tab === TAB_EXERCISE ? (
          <ExercisesDataTable
            title={heading}
            exercises={exerciseTasks}
            loading={exercisesLoading}
            error={exercisesError}
            onEdit={openExerciseForEdit}
            onDelete={removeTask}
            exerciseTypeOptions={exerciseTypeOptions}
            viewPeriod={viewPeriod}
            searchQuery={searchQuery}
            onExportReady={handleExportReady}
          />
        ) : null}

        {tab === TAB_WEIGHT ? (
          <WeightsDataTable
            title={heading}
            weights={weightTasks}
            loading={weightsLoading}
            error={weightsError}
            onEdit={openWeightForEdit}
            onDelete={removeTask}
            viewPeriod={viewPeriod}
            searchQuery={searchQuery}
            onExportReady={handleExportReady}
          />
        ) : null}
      </div>
      </div>

      {mealDialogOpen ? (
        <div
          className="meal-dialog-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMealDialog();
          }}
        >
          <div
            className="meal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={dialogTitleId} className="meal-dialog__title">
              {editingMealId ? "Edit meal" : "Add meal"}
            </h2>

            {referencesError ? (
              <p className="meal-dialog__error" role="alert">
                {referencesError} Make sure the API is running with{" "}
                <code>npm run dev</code>.
              </p>
            ) : null}

            <form className="meal-dialog__form" onSubmit={submitMeal}>
              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="meal-name">
                  Name <span className="meal-dialog__req">*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id="meal-name"
                  name="mealName"
                  type="text"
                  className="meal-dialog__input"
                  value={mealName}
                  onChange={(e) => {
                    setMealName(e.target.value);
                    setMealFormError("");
                  }}
                  list="meal-name-suggestions"
                  autoComplete="off"
                  placeholder="Start typing…"
                />
                <datalist id="meal-name-suggestions">
                  {mealNamePool.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
                <p className="meal-dialog__hint">Suggestions appear as you type; any name is allowed.</p>
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="meal-calories">
                  Estimated calories <span className="meal-dialog__req">*</span>
                </label>
                <input
                  id="meal-calories"
                  name="calories"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  className="meal-dialog__input"
                  value={mealCalories}
                  onChange={(e) => {
                    setMealCalories(e.target.value);
                    setMealFormError("");
                  }}
                  placeholder="e.g. 450"
                />
              </div>

              {/* <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="meal-weight">
                  Weight (optional)
                </label>
                <input
                  id="meal-weight"
                  name="weight"
                  type="number"
                  min={0}
                  step={0.1}
                  className="meal-dialog__input"
                  value={mealWeight}
                  onChange={(e) => setMealWeight(e.target.value)}
                  placeholder="grams"
                />
              </div> */}

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="meal-type">
                  Food category <span className="meal-dialog__req">*</span>
                </label>
                <select
                  id="meal-type"
                  name="mealType"
                  className="meal-dialog__input meal-dialog__select"
                  value={mealType}
                  onChange={(e) => {
                    setMealType(e.target.value);
                    setMealFormError("");
                  }}
                  required
                  disabled={referencesLoading}
                >
                  <option value="">
                    {referencesLoading ? "Loading categories…" : "Select category"}
                  </option>
                  {mealTypeOptions.map((opt) => (
                    <option key={opt.referenceId} value={String(opt.referenceId)}>
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="meal-dialog__checkbox-group">
                <legend className="meal-dialog__label">Nutrient category</legend>
                {referencesLoading ? (
                  <p className="meal-dialog__hint">Loading nutrient categories…</p>
                ) : foodCategoryOptions.length === 0 ? (
                  <p className="meal-dialog__hint">No nutrient categories found in the database.</p>
                ) : (
                  <div className="meal-dialog__checkbox-list">
                    {foodCategoryOptions.map((c) => (
                      <label key={c.referenceId} className="meal-dialog__checkbox-option">
                        <input
                          type="checkbox"
                          checked={mealCategories.includes(String(c.referenceId))}
                          onChange={() => toggleCategory(String(c.referenceId))}
                        />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              <div className="meal-dialog__datetime-row">
                <div className="meal-dialog__field">
                  <label className="meal-dialog__label" htmlFor="meal-date">
                    Date <span className="meal-dialog__req">*</span>
                  </label>
                  <input
                    id="meal-date"
                    name="date"
                    type="date"
                    className="meal-dialog__input"
                    value={mealDate}
                    onChange={(e) => {
                      setMealDate(e.target.value);
                      setMealFormError("");
                    }}
                  />
                </div>
                <div className="meal-dialog__field">
                  <label className="meal-dialog__label" htmlFor="meal-time">
                    Time <span className="meal-dialog__req">*</span>
                  </label>
                  <input
                    id="meal-time"
                    name="time"
                    type="time"
                    className="meal-dialog__input"
                    value={mealTime}
                    onChange={(e) => {
                      setMealTime(e.target.value);
                      setMealFormError("");
                    }}
                  />
                </div>
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="meal-notes">
                  Notes
                </label>
                <textarea
                  id="meal-notes"
                  name="mealNotes"
                  className="meal-dialog__input meal-dialog__textarea"
                  rows={4}
                  value={mealNotes}
                  onChange={(e) => setMealNotes(e.target.value)}
                  placeholder="Optional notes"
                />
              </div>

              {mealFormError ? (
                <p className="meal-dialog__error" role="alert">
                  {mealFormError}
                </p>
              ) : null}

              <div className="meal-dialog__actions">
                <button type="button" className="meal-dialog__btn meal-dialog__btn--secondary" onClick={closeMealDialog}>
                  Cancel
                </button>
                <button type="submit" className="meal-dialog__btn meal-dialog__btn--primary" disabled={mealSaving}>
                  {mealSaving ? "Saving…" : editingMealId ? "Update meal" : "Save meal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {exerciseDialogOpen ? (
        <div
          className="meal-dialog-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeExerciseDialog();
          }}
        >
          <div
            className="meal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={exerciseDialogTitleId}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={exerciseDialogTitleId} className="meal-dialog__title">
              {editingExerciseId ? "Edit exercise" : "Add exercise"}
            </h2>

            <form className="meal-dialog__form" onSubmit={submitExercise}>
              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="exercise-type">
                  Type <span className="meal-dialog__req">*</span>
                </label>
                <select
                  ref={exerciseTypeRef}
                  id="exercise-type"
                  name="exerciseType"
                  className="meal-dialog__input meal-dialog__select"
                  value={exType}
                  onChange={(e) => {
                    setExType(e.target.value);
                    setExFormError("");
                  }}
                  required
                  disabled={referencesLoading}
                >
                  <option value="">
                    {referencesLoading ? "Loading types…" : "Select type"}
                  </option>
                  {exerciseTypeOptions.map((opt) => (
                    <option key={opt.referenceId} value={String(opt.referenceId)}>
                      {opt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="exercise-duration">
                  Duration (minutes) <span className="meal-dialog__req">*</span>
                </label>
                <input
                  id="exercise-duration"
                  name="duration"
                  type="number"
                  min={1}
                  step={1}
                  inputMode="numeric"
                  className="meal-dialog__input"
                  value={exDuration}
                  onChange={(e) => {
                    setExDuration(e.target.value);
                    setExFormError("");
                  }}
                  placeholder="e.g. 30"
                />
              </div>

              <div className="meal-dialog__datetime-row">
                <div className="meal-dialog__field">
                  <label className="meal-dialog__label" htmlFor="exercise-date">
                    Date <span className="meal-dialog__req">*</span>
                  </label>
                  <input
                    id="exercise-date"
                    name="exerciseDate"
                    type="date"
                    className="meal-dialog__input"
                    value={exDate}
                    onChange={(e) => {
                      setExDate(e.target.value);
                      setExFormError("");
                    }}
                  />
                </div>
                <div className="meal-dialog__field">
                  <label className="meal-dialog__label" htmlFor="exercise-time">
                    Time <span className="meal-dialog__req">*</span>
                  </label>
                  <input
                    id="exercise-time"
                    name="exerciseTime"
                    type="time"
                    className="meal-dialog__input"
                    value={exTime}
                    onChange={(e) => {
                      setExTime(e.target.value);
                      setExFormError("");
                    }}
                  />
                </div>
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="exercise-notes">
                  Notes
                </label>
                <textarea
                  id="exercise-notes"
                  name="notes"
                  className="meal-dialog__input meal-dialog__textarea"
                  rows={4}
                  value={exNotes}
                  onChange={(e) => setExNotes(e.target.value)}
                  placeholder="Optional notes"
                />
              </div>

              {exFormError ? (
                <p className="meal-dialog__error" role="alert">
                  {exFormError}
                </p>
              ) : null}

              <div className="meal-dialog__actions">
                <button
                  type="button"
                  className="meal-dialog__btn meal-dialog__btn--secondary"
                  onClick={closeExerciseDialog}
                >
                  Cancel
                </button>
                <button type="submit" className="meal-dialog__btn meal-dialog__btn--primary" disabled={exerciseSaving}>
                  {exerciseSaving ? "Saving…" : editingExerciseId ? "Update exercise" : "Save exercise"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {weightDialogOpen ? (
        <div
          className="meal-dialog-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeWeightDialog();
          }}
        >
          <div
            className="meal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={weightDialogTitleId}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={weightDialogTitleId} className="meal-dialog__title">
              {editingWeightId ? "Edit weight" : "Log weight"}
            </h2>

            <form className="meal-dialog__form" onSubmit={submitWeight}>
              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="weight-unit">
                  Unit <span className="meal-dialog__req">*</span>
                </label>
                <select
                  ref={weightUnitRef}
                  id="weight-unit"
                  name="weightUnit"
                  className="meal-dialog__input meal-dialog__select"
                  value={wtUnit}
                  onChange={(e) => {
                    setWtUnit(e.target.value);
                    setWtFormError("");
                  }}
                >
                  {WEIGHT_UNITS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="weight-value">
                  Weight <span className="meal-dialog__req">*</span>
                </label>
                <input
                  id="weight-value"
                  name="weightValue"
                  type="number"
                  min={0.1}
                  step={0.1}
                  inputMode="decimal"
                  className="meal-dialog__input"
                  value={wtValue}
                  onChange={(e) => {
                    setWtValue(e.target.value);
                    setWtFormError("");
                  }}
                  placeholder={wtUnit === "kg" ? "e.g. 72.5" : "e.g. 165.4"}
                />
              </div>

              <div className="meal-dialog__field">
                <label className="meal-dialog__label" htmlFor="weight-date">
                  Date <span className="meal-dialog__req">*</span>
                </label>
                <input
                  id="weight-date"
                  name="weightDate"
                  type="date"
                  className="meal-dialog__input"
                  value={wtDate}
                  onChange={(e) => {
                    setWtDate(e.target.value);
                    setWtFormError("");
                  }}
                />
              </div>

              {wtFormError ? (
                <p className="meal-dialog__error" role="alert">
                  {wtFormError}
                </p>
              ) : null}

              <div className="meal-dialog__actions">
                <button
                  type="button"
                  className="meal-dialog__btn meal-dialog__btn--secondary"
                  onClick={closeWeightDialog}
                >
                  Cancel
                </button>
                <button type="submit" className="meal-dialog__btn meal-dialog__btn--primary" disabled={weightSaving}>
                  {weightSaving ? "Saving…" : editingWeightId ? "Update weight" : "Save weight"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
