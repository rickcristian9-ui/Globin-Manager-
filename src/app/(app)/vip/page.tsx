"use client";
import { Orders, Store } from "@/components/Store";
export default function Vip() { return <><Store only="vip" /><Orders queueOnly /></>; }
