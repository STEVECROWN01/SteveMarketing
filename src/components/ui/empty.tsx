"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * COMPOSANT « EMPTY » SHADCN/UI — exigé par le prompt de la page 404
 * personnalisée (VOLET 75). Bloc d'état vide réutilisable : media
 * (icône ou image), titre, description et zone de contenu (boutons).
 * Les sous-composants suivent l'API officielle shadcn :
 * Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription,
 * EmptyContent — EmptyMedia est varianté via cva.
 */

const emptyMediaVariants = cva(
  "flex shrink-0 items-center justify-center overflow-hidden",
  {
    variants: {
      variant: {
        icon: "size-12 rounded-lg border bg-muted text-muted-foreground",
        image: "size-16 rounded-lg",
        media: "",
      },
    },
    defaultVariants: {
      variant: "icon",
    },
  }
);

function Empty({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty"
      className={cn(
        "flex min-w-0 flex-col items-center justify-center gap-6 text-center",
        className
      )}
      {...props}
    />
  );
}

function EmptyHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-header"
      className={cn(
        "flex max-w-md shrink-0 flex-col items-center gap-2 text-center",
        className
      )}
      {...props}
    />
  );
}

function EmptyMedia({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) {
  return (
    <div
      data-slot="empty-media"
      className={cn(emptyMediaVariants({ variant }), className)}
      {...props}
    />
  );
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-title"
      className={cn("text-lg font-semibold tracking-tight", className)}
      {...props}
    />
  );
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="empty-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

function EmptyContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-content"
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-center gap-2.5",
        className
      )}
      {...props}
    />
  );
}

export {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  emptyMediaVariants,
};
