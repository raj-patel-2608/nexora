import React, { useEffect, useState } from 'react';
import { Upload, Download, Trash2, FileText, Search } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import { Card, EmptyState, PageHeader, StatusBadge, TabBar } from '../components/ui/Primitives';

const DOC_CATEGORIES = ['All', 'Reports', 'Operations', 'Compliance', 'Legal', 'General'];

export default function Documents() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('files');
  const [docs, setDocs] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 8 });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [uploadCat, setUploadCat] = useState('Reports');

  const [templateName, setTemplateName] = useState('welcome.txt');
  const [previewContent, setPreviewContent] = useState('');

  const [reportTitle, setReportTitle] = useState('Q4 Operations Summary');
  const [reportTemplate, setReportTemplate] = useState('Prepared for {{user.full_name}} ({{period}})');
  const [renderedReport, setRenderedReport] = useState('');

  const [xmlInput, setXmlInput] = useState(
    '<invoice>\n  <vendor>NorthStar Logistics</vendor>\n  <invoiceNumber>INV-2026-881</invoiceNumber>\n  <amount>1250.00</amount>\n  <notes>Standard freight</notes>\n</invoice>'
  );
  const [xmlResult, setXmlResult] = useState(null);

  const [catalogCode, setCatalogCode] = useState('COMP-101');
  const [catalogResults, setCatalogResults] = useState([]);

  const loadDocs = async (search = q, cat = category, pg = page) => {
    try {
      const params = new URLSearchParams({ q: search, category: cat, page: String(pg), limit: '8' });
      const data = await apiFetch(`/api/documents?${params.toString()}`);
      setDocs(data.documents || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  useEffect(() => {
    loadDocs('', 'All', 1);
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', title || file.name);
    fd.append('category', uploadCat);
    try {
      await apiFetch('/api/documents/upload', { method: 'POST', body: fd });
      setFile(null);
      setTitle('');
      addToast('Document uploaded', 'success');
      loadDocs(q, category, 1);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await apiFetch(`/api/documents/${deleteTarget.id}`, { method: 'DELETE' });
    addToast(`Deleted ${deleteTarget.title}`, 'info');
    setDeleteTarget(null);
    loadDocs(q, category, page);
  };

  const loadTemplatePreview = async () => {
    try {
      const data = await apiFetch(`/api/documents/preview?template=${encodeURIComponent(templateName)}`);
      setPreviewContent(data.content);
    } catch (err) {
      setPreviewContent(err.message);
    }
  };

  const generateReport = async (e) => {
    e.preventDefault();
    const data = await apiFetch('/api/documents/render-report', {
      method: 'POST',
      body: JSON.stringify({ title: reportTitle, template: reportTemplate, period: 'Q4 2026' }),
    });
    setRenderedReport(data.renderedOutput);
  };

  const importXml = async (e) => {
    e.preventDefault();
    const data = await apiFetch('/api/documents/import-xml', {
      method: 'POST',
      body: JSON.stringify({ xml: xmlInput }),
    });
    setXmlResult(data);
  };

  const searchCatalog = async (e) => {
    e.preventDefault();
    const data = await apiFetch(`/api/documents/catalog-search?code=${encodeURIComponent(catalogCode)}`);
    setCatalogResults(data.results || []);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Document Center" description="Manage corporate files, policy templates, custom reports, and XML invoice imports." />

      <TabBar
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'files', label: 'Files & Uploads' },
          { id: 'templates', label: 'Templates & Reports' },
          { id: 'xml', label: 'XML Import & Compliance' },
        ]}
      />

      {tab === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="p-5 h-fit">
            <form onSubmit={handleUpload} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                <Upload size={15} /> Upload Document
              </h2>
              <input
                type="text"
                placeholder="Document Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <select
                value={uploadCat}
                onChange={(e) => setUploadCat(e.target.value)}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white"
              >
                {DOC_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-zinc-600"
              />
              <button type="submit" className="w-full h-8 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors">
                Upload File
              </button>
            </form>
          </Card>

          <Card className="lg:col-span-2 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2 justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                    loadDocs(e.target.value, category, 1);
                  }}
                  placeholder="Search documents..."
                  className="w-full h-8 pl-8 pr-3 border border-zinc-200 rounded-md text-xs"
                />
              </div>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                  loadDocs(q, e.target.value, 1);
                }}
                className="h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white"
              >
                {DOC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>Category: {c}</option>
                ))}
              </select>
            </div>

            {docs.length === 0 ? (
              <EmptyState icon={FileText} title="No documents found" description="Try adjusting your search or category filter." />
            ) : (
              <div className="divide-y divide-zinc-100">
                {docs.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="text-zinc-400 shrink-0" size={16} />
                      <div className="min-w-0">
                        <div className="font-medium text-xs text-zinc-900 truncate" dangerouslySetInnerHTML={{ __html: d.title }} />
                        <div className="text-[11px] text-zinc-400 flex items-center gap-2 mt-0.5">
                          <span>{d.category}</span>
                          <span>•</span>
                          <span>{d.owner_name}</span>
                          <span>•</span>
                          <span className="tabular-nums">{d.file_size} B</span>
                          <StatusBadge status={d.status || 'approved'} />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={`/api/documents/download?file=${encodeURIComponent(d.filename)}`}
                        className="p-1.5 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                        title="Download"
                      >
                        <Download size={14} />
                      </a>
                      <button
                        onClick={() => setDeleteTarget(d)}
                        className="p-1.5 rounded border border-zinc-200 text-zinc-500 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={(nextPg) => {
                setPage(nextPg);
                loadDocs(q, category, nextPg);
              }}
            />
          </Card>
        </div>
      )}

      {tab === 'templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-zinc-900">Policy Template Viewer</h2>
            <div className="flex gap-2">
              <select
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white"
              >
                <option value="welcome.txt">welcome.txt</option>
                <option value="company-policy.txt">company-policy.txt</option>
                <option value="compliance-checklist.txt">compliance-checklist.txt</option>
              </select>
              <button type="button" onClick={loadTemplatePreview} className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Preview
              </button>
            </div>
            {previewContent && (
              <pre className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs whitespace-pre-wrap text-zinc-700 font-mono">
                {previewContent}
              </pre>
            )}
          </Card>

          <Card className="p-5">
            <form onSubmit={generateReport} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Custom Report Generator</h2>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
              <textarea
                rows={2}
                value={reportTemplate}
                onChange={(e) => setReportTemplate(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-md text-xs font-mono"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Render Report
              </button>
              {renderedReport && (
                <div className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs text-zinc-800">{renderedReport}</div>
              )}
            </form>
          </Card>
        </div>
      )}

      {tab === 'xml' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <form onSubmit={importXml} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">XML Invoice Import</h2>
              <textarea
                rows={5}
                value={xmlInput}
                onChange={(e) => setXmlInput(e.target.value)}
                className="w-full p-3 border border-zinc-200 rounded-md text-xs font-mono"
              />
              <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                Import XML
              </button>
              {xmlResult && (
                <pre className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs overflow-auto font-mono">
                  {JSON.stringify(xmlResult, null, 2)}
                </pre>
              )}
            </form>
          </Card>

          <Card className="p-5">
            <form onSubmit={searchCatalog} className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-900">Compliance Catalog Lookup</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={catalogCode}
                  onChange={(e) => setCatalogCode(e.target.value)}
                  placeholder="Document code (e.g. COMP-101)"
                  className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs"
                />
                <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
                  Lookup
                </button>
              </div>
              <div className="space-y-2">
                {catalogResults.map((item) => (
                  <div key={item.code} className="p-3 rounded-md bg-zinc-50 border border-zinc-200 text-xs">
                    <div className="font-semibold text-zinc-900">{item.code}: {item.title}</div>
                    <div className="text-zinc-500 mt-0.5">{item.department}</div>
                    <div className="text-zinc-700 mt-1">{item.summary}</div>
                  </div>
                ))}
              </div>
            </form>
          </Card>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
