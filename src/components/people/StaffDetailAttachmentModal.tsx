import React, { useState, useRef } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { StaffMember, StaffAttachment } from '../../types';
import {
  FileText,
  UploadCloud,
  Trash2,
  Download,
  Calendar,
  User,
  X,
  Plus,
  CheckCircle2,
  FileCheck,
  AlertCircle,
  FileSpreadsheet,
  Paperclip,
  Eye,
} from 'lucide-react';

interface StaffDetailAttachmentModalProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
}

export const StaffDetailAttachmentModal: React.FC<StaffDetailAttachmentModalProps> = ({
  staff,
  isOpen,
  onClose,
}) => {
  const { addStaffAttachment, deleteStaffAttachment } = useSchool();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedCategory, setSelectedCategory] = useState<StaffAttachment['category']>('Appraisal Report');
  const [attachmentNotes, setAttachmentNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  if (!isOpen || !staff) return null;

  const attachments = staff.attachments || [];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsUploading(true);

    const formatBytes = (bytes: number) => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const dataUrl = readerEvent.target?.result as string;

      let fileType = 'Report Form';
      const nameLower = selectedFile.name.toLowerCase();
      if (nameLower.endsWith('.pdf')) fileType = 'PDF Document';
      else if (nameLower.endsWith('.docx') || nameLower.endsWith('.doc')) fileType = 'Word Document';
      else if (nameLower.endsWith('.xlsx') || nameLower.endsWith('.xls') || nameLower.endsWith('.csv')) fileType = 'Spreadsheet';
      else if (nameLower.endsWith('.jpg') || nameLower.endsWith('.png') || nameLower.endsWith('.jpeg')) fileType = 'Image';

      addStaffAttachment(staff.id, {
        fileName: selectedFile.name,
        fileSize: formatBytes(selectedFile.size),
        fileType,
        category: selectedCategory,
        notes: attachmentNotes.trim() || undefined,
        fileDataUrl: dataUrl,
      });

      setIsUploading(false);
      setSelectedFile(null);
      setAttachmentNotes('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setUploadSuccessMsg(`Successfully attached "${selectedFile.name}" to ${staff.fullName}'s profile.`);
      setTimeout(() => setUploadSuccessMsg(null), 4000);
    };

    reader.readAsDataURL(selectedFile);
  };

  const handleDownloadAttachment = (att: StaffAttachment) => {
    if (att.fileDataUrl) {
      const link = document.createElement('a');
      link.href = att.fileDataUrl;
      link.download = att.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Create mock placeholder download if no data url
      const blob = new Blob([`Julitola International Schools Record\nFile: ${att.fileName}\nCategory: ${att.category}\nStaff: ${staff.fullName}\nUploaded: ${att.uploadedAt}`], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = att.fileName.endsWith('.txt') ? att.fileName : `${att.fileName}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] text-left">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              {staff.fullName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {staff.fullName}
                </h3>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                  {staff.staffId}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {staff.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {staff.position} · {staff.department} · {staff.phone}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Notification Msg */}
          {uploadSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{uploadSuccessMsg}</span>
            </div>
          )}

          {/* Upload Form Box */}
          <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-2">
              <Paperclip className="w-4 h-4 text-indigo-700" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-950">
                Attach Report Form or Official Record to Profile
              </h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Upload performance appraisals, lesson plan reviews, credential verifications, or term assessment reports directly to {staff.fullName}'s institutional file.
            </p>

            <form onSubmit={handleUploadSubmit} className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Form Category *
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-indigo-600 font-medium"
                  >
                    <option value="Appraisal Report">Performance Appraisal Report</option>
                    <option value="Lesson Plan Review">Lesson Plan & Scheme Review</option>
                    <option value="HOD Term Assessment">HOD Termly Assessment Report</option>
                    <option value="Credential / Certificate">Certificate / Academic Credential</option>
                    <option value="Disciplinary / Commendation">Disciplinary / Commendation Form</option>
                    <option value="Other Form">Other Official Report Form</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Select File (PDF, Word, Excel, Image) *
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    required
                    accept=".pdf,.docx,.doc,.xlsx,.xls,.csv,.jpg,.jpeg,.png"
                    onChange={handleFileSelect}
                    className="w-full text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 border border-slate-300 bg-white rounded-lg p-1 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1 text-xs">
                  Reviewer Notes / Summary (Optional)
                </label>
                <input
                  type="text"
                  value={attachmentNotes}
                  onChange={(e) => setAttachmentNotes(e.target.value)}
                  placeholder="e.g. Approved 1st Term lesson observation with satisfactory rating."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 bg-white outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!selectedFile || isUploading}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Attaching Document...' : 'Upload & Attach Report Form'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Attached Forms List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <span>Attached Report Forms & Documents ({attachments.length})</span>
              </h4>
            </div>

            {attachments.length === 0 ? (
              <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center space-y-2">
                <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  No report forms attached to this profile yet.
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Use the upload section above to attach appraisal forms, lesson plan evaluations, or credential files.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="p-3.5 bg-white hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-indigo-50 text-indigo-700 shrink-0 mt-0.5">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">{att.fileName}</span>
                          <span className="px-2 py-0.2 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                            {att.category}
                          </span>
                          {att.fileSize && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({att.fileSize})
                            </span>
                          )}
                        </div>

                        {att.notes && (
                          <p className="text-xs text-slate-600 italic">
                            "{att.notes}"
                          </p>
                        )}

                        <div className="flex items-center gap-3 text-[10px] text-slate-400">
                          <span>Attached: {att.uploadedAt}</span>
                          <span>·</span>
                          <span>By: {att.uploadedBy}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(att)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Download or preview file"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteStaffAttachment(staff.id, att.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        title="Delete attachment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Attached documents are preserved in institutional staff dossier.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/60 rounded-lg cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
