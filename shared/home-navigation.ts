/** A Home tab press is a fresh main-list visit, not a filtered search resume. */
export function mainHomeSearch() {
  return { q: "", type: "all", category: "", open: false };
}