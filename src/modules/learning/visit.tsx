"use client";
import { useEffect } from "react";
import { record } from "./actions";
// Record only a mounted lesson, never a Next.js prefetch.
export function Visit({ course, lesson }: { course: string; lesson: string }) {
  useEffect(() => {
    void record(course, lesson, false);
  }, [course, lesson]);
  return null;
}
