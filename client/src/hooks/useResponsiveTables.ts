import { useEffect } from "react";

/**
 * Lets any <table class="responsive-table"> collapse into stacked cards on
 * phones (see index.css). On small screens each cell shows its column title,
 * so this copies every <th> text onto the matching <td> as data-label.
 * Cells under an empty / "Actions" header become the card's action row.
 *
 * Watches the DOM so tables that render after data loads are labelled too.
 */
export function useResponsiveTables(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const label = () => {
      el.querySelectorAll<HTMLTableElement>("table.responsive-table").forEach((table) => {
        const headers = Array.from(table.querySelectorAll("thead th")).map(
          (th) => th.textContent?.trim() ?? ""
        );
        table.querySelectorAll("tbody tr").forEach((row) => {
          Array.from(row.children).forEach((cell, i) => {
            const td = cell as HTMLElement;
            if (td.hasAttribute("colspan")) return;
            const text = headers[i] ?? "";
            const isActions = text === "" || /^actions?$/i.test(text);
            const next = isActions ? "" : text;
            if (td.dataset.label !== next) td.dataset.label = next;
            td.classList.toggle("cell-actions", isActions);
          });
        });
      });
    };

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(label);
    };

    label();
    // childList only: setting data-* attributes does not retrigger the observer
    const observer = new MutationObserver(schedule);
    observer.observe(el, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [root]);
}
