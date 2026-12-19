import { twMerge } from "cn";
import { createTV } from "tailwind-variants/lite";

export { cn } from "cn";

// tailwind-variants 4 ships its own merge engine in its default entry; the app
// already has one (`cn`), so the shadcn components use the lite entry with
// cn's `twMerge` injected: one engine, the same merging as `cn()`.
export const tv = createTV({ twMerge });
export type { VariantProps } from "tailwind-variants/lite";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, "child"> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, "children"> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
