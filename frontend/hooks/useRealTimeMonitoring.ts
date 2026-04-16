import { useEffect, useMemo, useState } from "react";
import { io, type Socket } from "socket.io-client";

type MonitoringEvent = {
  candidateId: string;
  candidateEmail?: string;
  eventType?: string;
  severity?: string;
  status?: string;
  reason?: string;
  count?: number;
};

export function useRealTimeMonitoring(interviewId?: string, token?: string | null) {
  const [statusUpdates, setStatusUpdates] = useState<MonitoringEvent[]>([]);
  const [eventFeed, setEventFeed] = useState<MonitoringEvent[]>([]);

  const socketUrl = useMemo(() => process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:8080", []);

  useEffect(() => {
    if (!interviewId || !token) return;
    const socket: Socket = io(socketUrl, {
      transports: ["websocket"],
      auth: {
        token
      }
    });

    socket.emit("join:hr", { interviewId });
    socket.on("candidate:status", (event: MonitoringEvent) => {
      setStatusUpdates((current) => [event, ...current].slice(0, 50));
    });
    socket.on("proctoring:event", (event: MonitoringEvent) => {
      setEventFeed((current) => [event, ...current].slice(0, 100));
    });
    socket.on("invite:status", (event: MonitoringEvent) => {
      setEventFeed((current) => [event, ...current].slice(0, 100));
    });

    return () => {
      socket.disconnect();
    };
  }, [interviewId, socketUrl, token]);

  return {
    statusUpdates,
    eventFeed
  };
}
