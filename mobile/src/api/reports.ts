import { api } from "./client";
import type { Overview } from "../types";

export const reportApi = {
  overview: () => api.get<Overview>("/reports/overview"),
};
