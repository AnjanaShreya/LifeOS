import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";
import { Whisper, Tooltip } from "rsuite";

export const WorkspacesView: React.FC = () => {
  const { 
    workspaces, 
    notes, 
    links, 
    documents,
    addWorkspace,
    deleteWorkspace,
    addLink,
    deleteLink,
    addDocument,
    deleteDocument,
    setView,
    setSelectedNoteId,
    setNoteDraftWorkspaceId,
    activeWorkspaceId,
    setActiveWorkspaceId
  } = useNexus();

  // Selected active workspace ID for nested panels (defaults to Career workspace if found)
  const defaultWs = workspaces.find(w => w.name.toLowerCase() === "career") || workspaces[0];
  const [selectedWsId, setSelectedWsIdLocal] = useState<string>(activeWorkspaceId || defaultWs?.id || "");

  const setSelectedWsId = (id: string) => {
    setSelectedWsIdLocal(id);
    setActiveWorkspaceId(id);
  };

  React.useEffect(() => {
    if (activeWorkspaceId) {
      setSelectedWsIdLocal(activeWorkspaceId);
    } else if (defaultWs?.id) {
      setSelectedWsIdLocal(defaultWs.id);
      setActiveWorkspaceId(defaultWs.id);
    }
  }, [activeWorkspaceId, defaultWs?.id, setActiveWorkspaceId]);
  const [showAddWorkspaceForm, setShowAddWorkspaceForm] = useState(false);
  const [showAddLinkForm, setShowAddLinkForm] = useState(false);
  const [showAddDocForm, setShowAddDocForm] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  
  // Real Document upload states
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processUploadedFile = async (file: File) => {
    setUploadError(null);
    const sizeInMB = file.size / (1024 * 1024);
    if (sizeInMB > 5) {
      setUploadError("File exceeds 5MB size limit.");
      return;
    }

    const name = file.name;
    const extension = name.split(".").pop()?.toLowerCase() || "pdf";
    let type: "pdf" | "xlsx" | "docx" = "pdf";
    if (["xlsx", "xls", "csv"].includes(extension)) {
      type = "xlsx";
    } else if (["docx", "doc"].includes(extension)) {
      type = "docx";
    }

    const fileSizeStr = sizeInMB < 0.1 
      ? `${(file.size / 1024).toFixed(1)} KB` 
      : `${sizeInMB.toFixed(1)} MB`;

    await addDocument({
      workspaceId: activeWorkspace.id,
      fileName: name,
      fileType: type,
      fileSize: fileSizeStr
    });

    setShowAddDocForm(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  };

  const handleCopyLink = (linkId: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLinkId(linkId);
    setTimeout(() => {
      setCopiedLinkId(null);
    }, 2000);
  };

  // New forms states
  const [newWs, setNewWs] = useState({ name: "", description: "", icon: "work", color: "primary" });
  const [newLink, setNewLink] = useState({ title: "", url: "" });
  const [newDoc, setNewDoc] = useState({ fileName: "", fileType: "pdf", fileSize: "1.2 MB" });

  const activeWorkspace = workspaces.find(w => w.id === selectedWsId) || defaultWs || workspaces[0];

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWs.name || !newWs.description) return;
    await addWorkspace({
      name: newWs.name,
      description: newWs.description,
      icon: newWs.icon,
      color: newWs.color
    });
    setNewWs({ name: "", description: "", icon: "work", color: "primary" });
    setShowAddWorkspaceForm(false);
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newLink.title || !newLink.url) return;
    await addLink({
      workspaceId: activeWorkspace.id,
      title: newLink.title,
      url: newLink.url
    });
    setNewLink({ title: "", url: "" });
    setShowAddLinkForm(false);
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newDoc.fileName) return;
    await addDocument({
      workspaceId: activeWorkspace.id,
      fileName: newDoc.fileName,
      fileType: newDoc.fileType,
      fileSize: newDoc.fileSize
    });
    setNewDoc({ fileName: "", fileType: "pdf", fileSize: "1.2 MB" });
    setShowAddDocForm(false);
  };

  // Filter notes, links, and documents by active workspace ID
  const activeNotes = notes.filter(n => n.workspaceId === activeWorkspace?.id);
  const activeLinks = links.filter(l => l.workspaceId === activeWorkspace?.id);
  const activeDocs = documents.filter(d => d.workspaceId === activeWorkspace?.id);

  return (
    <div className="space-y-12 max-w-[1200px] mx-auto animate-in fade-in duration-300">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start sm:items-center gap-4">
        <div>
          <h3 className="font-display text-2xl lg:text-3xl font-bold mb-1">Knowledge Workspaces</h3>
          <p className="text-[#ccc3d8]/60 text-sm">Organize projects, links, assets, and secure notes inside isolated life silos.</p>
        </div>
        <button 
          onClick={() => setShowAddWorkspaceForm(!showAddWorkspaceForm)}
          className="bg-white text-slate-950 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm font-semibold hover:bg-opacity-90 transition-all cursor-pointer self-start sm:self-auto shrink-0"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          <span>New Workspace</span>
        </button>
      </div>

      {/* FORM: NEW WORKSPACE IN-PAGE */}
      {showAddWorkspaceForm && (
        <form onSubmit={handleCreateWorkspace} className="glass-card rounded-xl p-6 space-y-4 max-w-xl border-white/20">
          <h4 className="font-display font-semibold text-base text-white">Assemble Workspace</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Workspace Name</label>
              <input
                type="text"
                required
                value={newWs.name}
                onChange={(e) => setNewWs({...newWs, name: e.target.value})}
                placeholder="e.g. Travel Planning"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-white focus:border-transparent outline-none text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Description</label>
              <input
                type="text"
                required
                value={newWs.description}
                onChange={(e) => setNewWs({...newWs, description: e.target.value})}
                placeholder="resumes, goals, networking lists"
                className="w-full bg-[#201f22] border border-white/10 rounded-lg p-2.5 text-sm focus:ring-1 focus:ring-white focus:border-transparent outline-none text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Symbol icon</label>
              <select
                value={newWs.icon}
                onChange={(e) => setNewWs({...newWs, icon: e.target.value})}
                className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#e5e1e4] focus:outline-none focus:border-white/50 cursor-pointer transition-colors"
              >
                <option value="work">work</option>
                <option value="payments">payments</option>
                <option value="menu_book">menu_book</option>
                <option value="flight">flight</option>
                <option value="favorite">favorite</option>
                <option value="fitness_center">fitness_center</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono text-[#ccc3d8]/60 mb-1">Theme Accent</label>
              <select
                value={newWs.color}
                onChange={(e) => setNewWs({...newWs, color: e.target.value})}
                className="w-full bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#e5e1e4] focus:outline-none focus:border-white/50 cursor-pointer transition-colors"
              >
                <option value="primary">Electric Violet</option>
                <option value="secondary">Cyan</option>
                <option value="tertiary">Warm Peach</option>
                <option value="on-surface">Standard Platinum</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowAddWorkspaceForm(false)} className="px-4 py-2 text-xs text-[#ccc3d8]/60 hover:text-white">Cancel</button>
            <button type="submit" className="bg-white text-black px-4 py-2 rounded-lg text-xs font-bold font-mono">GENERATE WORKSPACE</button>
          </div>
        </form>
      )}

      {/* WORKSPACES CARDS LIST */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {workspaces.map((ws) => {
          const isActive = activeWorkspace?.id === ws.id;
          const notesCount = notes.filter(n => n.workspaceId === ws.id).length;
          const linksCount = links.filter(l => l.workspaceId === ws.id).length;
          const docsCount = documents.filter(d => d.workspaceId === ws.id).length;

          let iconColorClass = "text-white";
          let borderHighlight = "border-white/10";
          if (ws.color === "primary") {
            iconColorClass = "text-[#d2bbff] bg-[#d2bbff]/10 border-[#d2bbff]/20";
            if (isActive) borderHighlight = "border-[#d2bbff]";
          } else if (ws.color === "secondary") {
            iconColorClass = "text-[#89ceff] bg-[#89ceff]/10 border-[#89ceff]/20";
            if (isActive) borderHighlight = "border-[#89ceff]";
          } else if (ws.color === "tertiary") {
            iconColorClass = "text-[#ffb784] bg-[#ffb784]/10 border-[#ffb784]/20";
            if (isActive) borderHighlight = "border-[#ffb784]";
          }

          return (
            <div 
              key={ws.id} 
              onClick={() => setSelectedWsId(ws.id)}
              className={`glass-card rounded-xl p-6 relative group cursor-pointer overflow-hidden ${borderHighlight}`}
            >
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-15 transition-opacity">
                <span className="material-symbols-outlined text-6xl">{ws.icon}</span>
              </div>

              <div className="flex justify-between items-start mb-6">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center border ${iconColorClass}`}>
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{ws.icon}</span>
                </div>
                {isActive && (
                  <span className="font-mono text-[9px] font-bold bg-[#d2bbff]/20 text-[#d2bbff] px-2.5 py-0.5 rounded-full border border-[#d2bbff]/30 uppercase tracking-widest">Active</span>
                )}
              </div>

              <div>
                <h3 className="font-display font-bold text-lg text-white mb-1.5">{ws.name}</h3>
                <p className="text-[#ccc3d8]/60 text-xs line-clamp-2 h-8 mb-6">{ws.description}</p>
                <div className="flex justify-between items-center border-t border-white/5 pt-4 text-[10px] font-mono text-[#ccc3d8]/40">
                  <span>{notesCount} Notes • {linksCount} Links • {docsCount} Docs</span>
                  
                  {/* Delete Workspace Button (if not default Career) */}
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm("Are you sure? This deletes ALL nested notes, links, and documents within this workspace!")) {
                        deleteWorkspace(ws.id);
                      }
                    }}
                    className="opacity-0 group-hover:opacity-100 hover:text-[#ffb4ab] transition-opacity cursor-pointer p-1 rounded hover:bg-white/5"
                    title="Delete workspace"
                  >
                    <span className="material-symbols-outlined text-xs">delete</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* ACTIVE WORKSPACE NESTED PREVIEW (CAREER WORKSPACE BY DEFAULT) */}
      {activeWorkspace && (
        <section className="space-y-6 animate-in fade-in duration-300" id="workspace-nested-details">
          <div className="flex flex-col sm:flex-row sm:items-start sm:items-center sm:justify-between gap-3 border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-[#d2bbff] rounded-full"></div>
              <h2 className="font-display text-xl font-bold text-white">{activeWorkspace.name} Portfolio Dashboard</h2>
            </div>
            
            <div className="flex gap-3 self-start sm:self-auto shrink-0">
              <button 
                onClick={() => setShowAddLinkForm(!showAddLinkForm)}
                className="bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#ccc3d8] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">link</span>
                <span>Add Web Link</span>
              </button>
              <button 
                onClick={() => setShowAddDocForm(!showAddDocForm)}
                className="bg-[#201f22] hover:bg-[#2a2a2c] border border-white/10 px-3.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-semibold text-[#ccc3d8] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">upload_file</span>
                <span>Log File Asset</span>
              </button>
            </div>
          </div>

          {/* Inline Link Form */}
          {showAddLinkForm && (
            <form onSubmit={handleCreateLink} className="glass-card rounded-xl p-4 max-w-md space-y-3">
              <h5 className="text-xs font-mono font-bold text-[#89ceff]">Save Project Web Link</h5>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Link Title (e.g. Pragmatic PM)"
                  value={newLink.title}
                  onChange={(e) => setNewLink({...newLink, title: e.target.value})}
                  className="bg-[#201f22] border border-white/10 rounded p-2 text-xs text-white"
                />
                <input
                  type="url"
                  required
                  placeholder="URL (https://...)"
                  value={newLink.url}
                  onChange={(e) => setNewLink({...newLink, url: e.target.value})}
                  className="bg-[#201f22] border border-white/10 rounded p-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-2 text-[10px]">
                <button type="button" onClick={() => setShowAddLinkForm(false)} className="text-gray-400">Cancel</button>
                <button type="submit" className="bg-[#89ceff] text-black px-3 py-1 rounded font-bold font-mono">SAVE LINK</button>
              </div>
            </form>
          )}

          {/* Inline Doc Form */}
          {showAddDocForm && (
            <div className="glass-card rounded-xl p-5 max-w-md space-y-4 border border-[#ffb784]/30">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h5 className="text-xs font-mono font-bold text-[#ffb784] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">cloud_upload</span>
                  Upload Workspace Document Asset
                </h5>
                <button 
                  onClick={() => {
                    setShowAddDocForm(false);
                    setUploadError(null);
                  }}
                  className="text-gray-400 hover:text-white cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>

              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center gap-3 transition-all cursor-pointer ${
                  dragActive 
                    ? "border-[#ffb784] bg-[#ffb784]/10 scale-[1.02]" 
                    : "border-white/10 hover:border-[#ffb784]/40 hover:bg-white/[0.02]"
                }`}
                onClick={() => document.getElementById("file-upload-input")?.click()}
              >
                <input 
                  id="file-upload-input"
                  type="file" 
                  className="hidden" 
                  onChange={handleFileInput}
                  accept=".pdf,.xlsx,.xls,.docx,.doc,.csv"
                />
                
                <div className="w-12 h-12 rounded-full bg-[#ffb784]/10 text-[#ffb784] flex items-center justify-center">
                  <span className="material-symbols-outlined text-2xl">upload_file</span>
                </div>
                
                <div>
                  <p className="text-xs font-semibold text-white">Drag & drop your file here, or <span className="text-[#ffb784] hover:underline">browse</span></p>
                  <p className="text-[10px] text-[#ccc3d8]/40 mt-1">Supports PDF, XLSX, DOCX (Max 5MB)</p>
                </div>
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 p-2.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-mono">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{uploadError}</span>
                </div>
              )}
            </div>
          )}

          {/* 3-Panel Nest Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Panel 1: Notes list */}
            <div className="glass-card rounded-xl flex flex-col h-[400px]">
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#d2bbff]">description</span>
                  <span className="font-bold text-sm text-white">Secure Notes</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#ccc3d8]/40">{activeNotes.length} Nodes</span>
                  <button
                    onClick={() => {
                      setNoteDraftWorkspaceId(activeWorkspace.id);
                      setSelectedNoteId("new");
                      setView("notes");
                    }}
                    className="p-1 rounded bg-[#d2bbff]/10 hover:bg-[#d2bbff] text-[#d2bbff] hover:text-slate-950 transition-all cursor-pointer flex items-center justify-center border border-[#d2bbff]/20"
                    title="Add note in this workspace"
                  >
                    <span className="material-symbols-outlined text-xs font-bold">add</span>
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {activeNotes.length === 0 ? (
                  <p className="text-center text-[#ccc3d8]/30 text-xs py-16">No notes logged inside this workspace.</p>
                ) : (
                  activeNotes.map((note) => (
                    <div 
                      key={note.id} 
                      onClick={() => {
                        setSelectedNoteId(note.id);
                        setView("notes");
                      }}
                      className="p-3 rounded-lg bg-white/[0.01] hover:bg-white/5 cursor-pointer transition-colors border border-transparent hover:border-white/5"
                    >
                      <h4 className="font-semibold text-xs text-[#ccc3d8] hover:text-[#d2bbff] transition-colors">{note.title}</h4>
                      <p className="text-[10px] text-gray-500 mt-1 line-clamp-2">{note.content || "No content details."}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Panel 2: Links Panel */}
            <div className="glass-card rounded-xl flex flex-col h-[400px]">
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#89ceff]">link</span>
                  <span className="font-bold text-sm text-white">Digital Hyperlinks</span>
                </div>
                <span className="font-mono text-[10px] text-[#ccc3d8]/40">{activeLinks.length} Links</span>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {activeLinks.length === 0 ? (
                  <p className="text-center text-[#ccc3d8]/30 text-xs py-16">No saved links linked to this workspace.</p>
                ) : (
                  activeLinks.map((link) => (
                    <div key={link.id} className="flex items-start justify-between p-2.5 bg-white/[0.01] hover:bg-white/5 rounded-lg border border-white/5 group transition-all">
                      <div className="flex items-center gap-3">
                        <img className="w-8 h-8 rounded-lg object-cover bg-neutral-900 border border-white/10" src={link.logoUrl} alt="logo" referrerPolicy="no-referrer" />
                        <div className="max-w-[150px]">
                          <Whisper speaker={<Tooltip>{link.title}</Tooltip>} trigger="hover" placement="top">
                            <p className="text-xs font-medium text-white truncate cursor-pointer">{link.title}</p>
                          </Whisper>
                          <Whisper speaker={<Tooltip>{link.url}</Tooltip>} trigger="hover" placement="top">
                            <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-[#89ceff] hover:underline truncate block cursor-pointer">{link.url}</a>
                          </Whisper>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleCopyLink(link.id, link.url)}
                          className="opacity-0 group-hover:opacity-100 text-[#89ceff] hover:bg-white/10 p-1 rounded transition-opacity cursor-pointer flex items-center justify-center"
                          title="Copy Link URL"
                        >
                          <span className="material-symbols-outlined text-xs">
                            {copiedLinkId === link.id ? "check" : "content_copy"}
                          </span>
                        </button>
                        <button 
                          onClick={() => deleteLink(link.id)}
                          className="opacity-0 group-hover:opacity-100 text-[#ffb4ab] hover:bg-[#ffb4ab]/10 p-1 rounded transition-opacity cursor-pointer flex items-center justify-center"
                          title="Delete Link"
                        >
                          <span className="material-symbols-outlined text-xs">close</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Panel 3: Documents Asset Grid */}
            <div className="glass-card rounded-xl flex flex-col h-[400px]">
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#ffb784]">folder_open</span>
                  <span className="font-bold text-sm text-white">Assets & Docs</span>
                </div>
                <span className="font-mono text-[10px] text-[#ccc3d8]/40">{activeDocs.length} Locked</span>
              </div>
              <div className="flex-1 p-4 grid grid-cols-2 gap-3 overflow-y-auto">
                {activeDocs.length === 0 ? (
                  <p className="text-center text-[#ccc3d8]/30 text-xs py-16 col-span-2">No documents mapped to this workspace.</p>
                ) : (
                  activeDocs.map((doc) => (
                    <div key={doc.id} className="p-3 border border-white/10 rounded-lg bg-[#1c1b1d] hover:border-[#ffb784]/40 cursor-pointer transition-all flex flex-col items-center justify-between text-center gap-2 group relative">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteDocument(doc.id);
                        }}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-[#ffb4ab] hover:bg-white/5 p-0.5 rounded transition-opacity cursor-pointer"
                        title="Remove file"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>

                      <span className="material-symbols-outlined text-2xl text-[#ffb784] group-hover:scale-110 transition-transform">
                        {doc.fileType === "pdf" ? "picture_as_pdf" : doc.fileType === "xlsx" ? "table_chart" : "description"}
                      </span>
                      <div>
                        <Whisper speaker={<Tooltip>{doc.fileName}</Tooltip>} trigger="hover" placement="top">
                          <p className="font-mono text-[10px] font-medium text-white truncate max-w-[100px] cursor-pointer">{doc.fileName}</p>
                        </Whisper>
                        <p className="text-[9px] text-[#ccc3d8]/40 font-mono mt-0.5">{doc.fileSize} • {doc.fileType.toUpperCase()}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </section>
      )}

    </div>
  );
};
