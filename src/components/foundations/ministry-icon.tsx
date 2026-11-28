"use client";

import type { FC, SVGProps } from "react";
import {
  ArrowNarrowRight,
  Bell01,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  DotsHorizontal,
  Grid01,
  Heart,
  HeartHand,
  Home01,
  Pin01,
  Plus,
  RefreshCw01,
  Send01,
  Settings01,
  Stars01,
  Users01,
  XClose,
} from "@untitledui/icons";

export type MinistryIconName =
  | "arrow"
  | "bell"
  | "calendar"
  | "check"
  | "chevron"
  | "clock"
  | "close"
  | "dots"
  | "grid"
  | "heart"
  | "heart-hand"
  | "home"
  | "people"
  | "pin"
  | "plus"
  | "refresh"
  | "send"
  | "settings"
  | "spark";

type IconComponent = FC<SVGProps<SVGSVGElement> & { size?: number; color?: string }>;

const icons: Record<MinistryIconName, IconComponent> = {
  arrow: ArrowNarrowRight,
  bell: Bell01,
  calendar: Calendar,
  check: Check,
  chevron: ChevronDown,
  clock: Clock,
  close: XClose,
  dots: DotsHorizontal,
  grid: Grid01,
  heart: Heart,
  "heart-hand": HeartHand,
  home: Home01,
  people: Users01,
  pin: Pin01,
  plus: Plus,
  refresh: RefreshCw01,
  send: Send01,
  settings: Settings01,
  spark: Stars01,
};

export function MinistryIcon({
  name,
  size = 18,
  ...props
}: { name: MinistryIconName; size?: number } & SVGProps<SVGSVGElement>) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" size={size} {...props} />;
}
