import React, { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Card, PageHeader, StatusBadge, TabBar } from '../components/ui/Primitives';

export default function Employees() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [approvals, setApprovals] = useState([]);

  const loadAll = async () => {
    try {
      const [eData, dData, aData] = await Promise.all([
        apiFetch('/api/employees'),
        apiFetch('/api/employees/departments'),
        apiFetch('/api/employees/approvals'),
      ]);
      setEmployees(eData.employees || []);
      setDepartments(dData.departments || []);
      setApprovals(aData.approvals || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const decide = async (id, decision) => {
    await apiFetch(`/api/employees/approvals/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    addToast(`Request ${decision}`, 'success');
    loadAll();
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Workforce & Approvals" description="View staff rosters, department budgets, and pending operational approvals." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'employees', label: 'Staff Roster' },
          { id: 'departments', label: 'Departments' },
          { id: 'approvals', label: `Approvals (${approvals.filter((a) => a.status === 'pending').length})` },
        ]}
      />

      {tab === 'employees' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Code</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Department</th>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {employees.map((e) => (
                  <tr key={e.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{e.employee_code}</td>
                    <td className="px-4 py-2.5 font-medium text-zinc-900">{e.full_name}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{e.email}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{e.department}</td>
                    <td className="px-4 py-2.5 text-zinc-600">{e.role_title}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'departments' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {departments.map((d) => (
            <Card key={d.id} className="p-4 text-xs space-y-1">
              <div className="font-mono text-[11px] font-medium text-brand-600">{d.code}</div>
              <div className="font-semibold text-sm text-zinc-900">{d.name}</div>
              <div className="text-zinc-600">Manager: {d.manager_name}</div>
              <div className="text-zinc-500 tabular-nums">Annual Budget: ${Number(d.budget).toLocaleString()}</div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'approvals' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50/80 border-b border-zinc-200/80 text-zinc-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Requester</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-4 py-2.5 font-medium">Amount</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {approvals.map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-50/70">
                    <td className="px-4 py-2.5 font-medium text-zinc-900">{a.requester_name}</td>
                    <td className="px-4 py-2.5 font-mono text-zinc-500">{a.request_type}</td>
                    <td className="px-4 py-2.5 text-zinc-700">{a.title}</td>
                    <td className="px-4 py-2.5 tabular-nums font-medium">${Number(a.amount).toFixed(2)}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-2.5 text-right space-x-1.5">
                      {a.status === 'pending' && (
                        <>
                          <button onClick={() => decide(a.id, 'approved')} className="h-7 px-2.5 rounded bg-zinc-900 text-white text-[11px] font-medium">
                            Approve
                          </button>
                          <button onClick={() => decide(a.id, 'rejected')} className="h-7 px-2.5 rounded border border-zinc-200 text-[11px] font-medium">
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
