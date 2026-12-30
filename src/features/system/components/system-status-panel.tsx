"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Server,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { env } from "@/lib/env";
import { healthService } from "@/services/health.service";

export function SystemStatusPanel() {
  const liveness = useQuery({
    queryKey: ["health", "liveness"],
    queryFn: healthService.getLiveness,
  });

  const readiness = useQuery({
    queryKey: ["health", "readiness"],
    queryFn: healthService.getReadiness,
  });

  const isRefreshing = liveness.isFetching || readiness.isFetching;

  const handleRefresh = () => {
    void liveness.refetch();
    void readiness.refetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Backend Connectivity &amp; Readiness
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Live verification against{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs text-slate-800">
              {env.NEXT_PUBLIC_API_BASE_URL}
            </code>
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          Refresh Checks
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-slate-600" />
                <CardTitle>API Liveness</CardTitle>
              </div>
              {liveness.isPending ? (
                <Badge variant="neutral">Checking</Badge>
              ) : liveness.isError ? (
                <Badge variant="danger">
                  <XCircle className="h-3.5 w-3.5" />
                  Unreachable
                </Badge>
              ) : (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </Badge>
              )}
            </div>
            <CardDescription>
              Endpoint: <code>GET /api/v1/health</code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {liveness.isPending ? (
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : liveness.isError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <p className="font-medium">Unable to reach FastAPI backend.</p>
                <p className="mt-1 text-xs text-red-700">
                  {liveness.error.message}
                </p>
              </div>
            ) : (
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-medium text-slate-900">
                    {liveness.data.service}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Version</dt>
                  <dd className="font-mono text-xs text-slate-800">
                    {liveness.data.version}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Environment</dt>
                  <dd className="font-medium text-slate-900">
                    {liveness.data.environment}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Server Time (UTC)</dt>
                  <dd className="font-mono text-xs text-slate-700">
                    {liveness.data.timestamp}
                  </dd>
                </div>
              </dl>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-slate-600" />
                <CardTitle>Infrastructure Readiness</CardTitle>
              </div>
              {readiness.isPending ? (
                <Badge variant="neutral">Checking</Badge>
              ) : readiness.isError ? (
                <Badge variant="danger">
                  <XCircle className="h-3.5 w-3.5" />
                  Error
                </Badge>
              ) : readiness.data.status === "ready" ? (
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready
                </Badge>
              ) : (
                <Badge variant="warning">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Degraded
                </Badge>
              )}
            </div>
            <CardDescription>
              Endpoint: <code>GET /api/v1/health/ready</code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {readiness.isPending ? (
              <div className="space-y-2.5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : readiness.isError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <p className="font-medium">Readiness check failed.</p>
                <p className="mt-1 text-xs text-red-700">
                  {readiness.error.message}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(readiness.data.dependencies).map(
                  ([name, dep]) => (
                    <div
                      key={name}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium capitalize text-slate-900">
                          {name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-500">
                            {dep.latency_ms} ms
                          </span>
                          <Badge
                            variant={dep.status === "ok" ? "success" : "danger"}
                          >
                            {dep.status}
                          </Badge>
                        </div>
                      </div>
                      {dep.error && (
                        <p className="mt-1.5 text-xs text-red-700">
                          {dep.error}
                          {typeof dep.details?.message === "string"
                            ? `: ${dep.details.message}`
                            : ""}
                        </p>
                      )}
                      {name === "database" &&
                        dep.status === "ok" &&
                        typeof dep.details?.pgvector_enabled === "boolean" && (
                          <p className="mt-1 text-xs text-slate-600">
                            pgvector:{" "}
                            {dep.details.pgvector_enabled
                              ? "enabled"
                              : "not enabled yet (run alembic upgrade head)"}
                          </p>
                        )}
                    </div>
                  ),
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
