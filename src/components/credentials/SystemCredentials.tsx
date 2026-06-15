"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import CredentialTypeBadge from "./CredentialTypeBadge";
import CredentialStatusBadge from "./CredentialStatusBadge";
import CredentialActions from "./CredentialActions";
import EnvironmentBadge from "@/components/environments/EnvironmentBadge";

interface Credential {
  id: string;
  credentialType: string;
  credentialName: string;
  username: string;
  role: string | null;
  owner: string;
  status: string;
  expireDate: string | null;
  environment: { id: string; environmentName: string };
  component: { id: string; componentName: string; domain: string | null } | null;
}

interface Props {
  systemId: string;
  canCreate: boolean;
  canEdit: boolean;
  canReveal: boolean;
  canRevealProd: boolean;
  canCopy: boolean;
}

const PROD_ENVS = ["PROD", "PRE_PROD"];

export default function SystemCredentials({ systemId, canCreate, canEdit, canReveal, canRevealProd, canCopy }: Props) {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/credentials?systemId=${systemId}&limit=100`)
      .then((r) => r.json())
      .then((data) => setCredentials(data.credentials ?? []))
      .finally(() => setLoading(false));
  }, [systemId]);

  if (loading) return (
    <div className="text-center py-6 text-gray-600 text-sm">กำลังโหลด Credentials...</div>
  );

  return (
    <div className="space-y-3">
      {credentials.length === 0 ? (
        <div className="text-center py-8 text-gray-600">
          <KeyRound className="w-7 h-7 mx-auto mb-2 opacity-30" />
          <p className="text-sm">ยังไม่มี Credential</p>
          {canCreate && (
            <Link href={`/credentials/new`}
              className="text-xs text-blue-400 hover:text-blue-300 mt-2 inline-block">
              + เพิ่ม Credential แรก
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-left">
                <th className="pb-2 pr-4 text-gray-500 font-medium whitespace-nowrap">Env / Component</th>
                <th className="pb-2 pr-4 text-gray-500 font-medium whitespace-nowrap">ประเภท</th>
                <th className="pb-2 pr-4 text-gray-500 font-medium">ชื่อ</th>
                <th className="pb-2 pr-4 text-gray-500 font-medium">Username</th>
                <th className="pb-2 pr-4 text-gray-500 font-medium whitespace-nowrap">สถานะ</th>
                <th className="pb-2 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {credentials.map((cred) => {
                const isProd = PROD_ENVS.includes(cred.environment.environmentName);
                return (
                  <tr key={cred.id} className="hover:bg-gray-800/30 transition-colors">
                    <td className="py-2.5 pr-4">
                      <EnvironmentBadge type={cred.environment.environmentName} />
                      <div className="text-gray-500 mt-1 max-w-[180px] truncate">
                        {cred.component
                          ? `${cred.component.componentName}${cred.component.domain ? ` · ${cred.component.domain}` : ""}`
                          : "Environment Level"}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      <CredentialTypeBadge type={cred.credentialType} />
                    </td>
                    <td className="py-2.5 pr-4">
                      <div className="text-white font-medium">{cred.credentialName}</div>
                      {cred.role && <div className="text-gray-500">{cred.role}</div>}
                    </td>
                    <td className="py-2.5 pr-4">
                      <code className="text-gray-300 font-mono">{cred.username}</code>
                    </td>
                    <td className="py-2.5 pr-4">
                      <CredentialStatusBadge status={cred.status} />
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CredentialActions
                          credentialId={cred.id}
                          username={cred.username}
                          canReveal={canReveal}
                          canCopy={canCopy}
                          isProd={isProd}
                          canRevealProd={canRevealProd}
                        />
                        {canEdit && (
                          <Link href={`/credentials/${cred.id}/edit`}
                            className="bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white px-2 py-1 rounded-lg transition-colors">
                            แก้ไข
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
