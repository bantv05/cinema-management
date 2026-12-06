"use client";

import { useEffect, useRef, useState } from "react";

export type WebSocketSeatEventType =
  | "SEAT_HELD"
  | "SEAT_RELEASED"
  | "SEAT_BOOKED"
  | "SEAT_EXPIRED"
  | "SEAT_HOLD_FAILED";

export interface WebSocketSeatItem {
  showtimeSeatId: number;
  seatId?: number;
  seatRow?: string;
  seatColumn?: number;
  seatTypeName?: string;
  status: "AVAILABLE" | "LOCKED" | "BOOKED";
}

export interface SeatStatusEvent {
  eventType: WebSocketSeatEventType;
  showtimeId: number;
  userId?: number;
  seats: WebSocketSeatItem[];
  lockExpireAt?: string;
  timestamp?: string;
}

interface UseSeatWebSocketOptions {
  showtimeId: number | null | undefined;
  onSeatEvent: (event: SeatStatusEvent) => void;
  enabled?: boolean;
}

// Kết nối WebSocket thuần theo giao thức STOMP để nhận cập nhật trạng thái ghế theo thời gian thực
export function useSeatWebSocket({
  showtimeId,
  onSeatEvent,
  enabled = true,
}: UseSeatWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectTrigger, setReconnectTrigger] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const onSeatEventRef = useRef(onSeatEvent);

  useEffect(() => {
    onSeatEventRef.current = onSeatEvent;
  }, [onSeatEvent]);

  useEffect(() => {
    if (!enabled || !showtimeId || showtimeId <= 0) return;
    if (typeof window === "undefined") return;

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
    const wsUrl = baseUrl.replace(/^http/, "ws") + "/ws";

    let socket: WebSocket | null = null;

    try {
      socket = new WebSocket(wsUrl);
      wsRef.current = socket;

      socket.onopen = () => {
        // Gửi frame STOMP CONNECT kết thúc bằng ký tự null (\0)
        const connectFrame =
          "CONNECT\naccept-version:1.2,1.1,1.0\nheart-beat:10000,10000\n\n\0";
        socket?.send(connectFrame);
      };

      socket.onmessage = (event) => {
        const raw = typeof event.data === "string" ? event.data : "";
        if (!raw) return;

        if (raw.startsWith("CONNECTED")) {
          setIsConnected(true);
          const subId = `sub-showtime-${showtimeId}`;
          const subFrame = `SUBSCRIBE\nid:${subId}\ndestination:/topic/showtime/${showtimeId}/seats\n\n\0`;
          socket?.send(subFrame);
          return;
        }

        if (raw.startsWith("MESSAGE")) {
          // Body JSON của frame STOMP nằm sau dòng trống (\n\n) và trước ký tự \0
          try {
            const bodyIndex = raw.indexOf("\n\n");
            if (bodyIndex !== -1) {
              let body = raw.slice(bodyIndex + 2);
              if (body.endsWith("\0")) {
                body = body.slice(0, -1);
              }
              const parsed: SeatStatusEvent = JSON.parse(body.trim());
              onSeatEventRef.current(parsed);
            }
          } catch (err) {
            console.error("Lỗi parse message WebSocket STOMP:", err);
          }
        }
      };

      socket.onerror = () => {
        setIsConnected(false);
      };

      socket.onclose = () => {
        setIsConnected(false);
        if (enabled && showtimeId) {
          reconnectTimeoutRef.current = setTimeout(() => {
            setReconnectTrigger((prev) => prev + 1);
          }, 3000);
        }
      };
    } catch {
      if (enabled && showtimeId) {
        reconnectTimeoutRef.current = setTimeout(() => {
          setReconnectTrigger((prev) => prev + 1);
        }, 5000);
      }
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socket) {
        try {
          if (socket.readyState === WebSocket.OPEN) {
            const subId = `sub-showtime-${showtimeId}`;
            socket.send(`UNSUBSCRIBE\nid:${subId}\n\n\0`);
            socket.send("DISCONNECT\n\n\0");
          }
          socket.close();
        } catch {
        }
      }
      wsRef.current = null;
      setIsConnected(false);
    };
  }, [enabled, showtimeId, reconnectTrigger]);

  return { isConnected };
}
