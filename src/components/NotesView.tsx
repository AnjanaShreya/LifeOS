import React, { useState } from "react";
import { useNexus } from "../context/NexusContext.js";
import { Whisper, Tooltip } from "rsuite";

export const NotesView: React.FC = () => {
  const { 
    notes, 
    workspaces, 
    addNote, 
    updateNote, 
    deleteNote,
    selectedNoteId,
    setSelectedNoteId,
    noteDraftWorkspaceId,
    setNoteDraftWorkspaceId,
    activeWorkspaceId
  } = useNexus();
  
  const [searchQuery, setSearchValue] = useState("");
  
  // Note formulation states for creating a new note
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newWorkspaceId, setNewWorkspaceId] = useState("");
  const [newTags, setNewTags] = useState("");

  const isCreating = selectedNoteId === "new";
  const activeNote = notes.find(n => n.id === selectedNoteId);

  // Edit fields
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState("");

  // Initialize edit fields when note selection changes
  React.useEffect(() => {
    if (activeNote) {
      setEditTitle(activeNote.title);
      setEditContent(activeNote.content);
      setEditTags((activeNote.tags || []).join(", "));
    }
  }, [selectedNoteId, activeNote]);

  // Support preset workspace drafts from outside
  React.useEffect(() => {
    if (noteDraftWorkspaceId) {
      setSelectedNoteId("new");
      setNewWorkspaceId(noteDraftWorkspaceId);
      setNoteDraftWorkspaceId(null);
    }
  }, [noteDraftWorkspaceId, setSelectedNoteId, setNoteDraftWorkspaceId]);

  // Set default workspace for new notes based on activeWorkspaceId
  React.useEffect(() => {
    if (isCreating) {
      if (activeWorkspaceId) {
        setNewWorkspaceId(activeWorkspaceId);
      } else if (workspaces.length > 0) {
        setNewWorkspaceId(workspaces[0].id);
      }
    }
  }, [isCreating, activeWorkspaceId, workspaces]);

  // Auto-select first note if none is selected and we aren't creating
  React.useEffect(() => {
    if ((!selectedNoteId || selectedNoteId === "") && notes.length > 0 && selectedNoteId !== "new") {
      setSelectedNoteId(notes[0].id);
    }
  }, [selectedNoteId, notes, setSelectedNoteId]);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newWorkspaceId) return;

    await addNote({
      workspaceId: newWorkspaceId,
      title: newTitle,
      content: newContent,
      tags: newTags ? newTags.split(",").map(t => t.trim()) : []
    });

    setNewTitle("");
    setNewContent("");
    setNewWorkspaceId("");
    setNewTags("");
    
    // Auto-select the newly created note (usually the first one in the updated notes list)
    if (notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    } else {
      setSelectedNoteId("");
    }
  };

  const handleUpdateActiveNote = async () => {
    if (!activeNote) return;
    await updateNote(activeNote.id, {
      title: editTitle,
      content: editContent,
      tags: editTags ? editTags.split(",").map(t => t.trim()) : []
    });
  };

  const filteredNotes = notes.filter(n => {
    const query = searchQuery.toLowerCase();
    return n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query);
  });

  const hasUnsavedChanges = activeNote && (
    editTitle !== activeNote.title || 
    editContent !== activeNote.content || 
    editTags !== (activeNote.tags || []).join(", ")
  );

  return (
    <div className="max-w-[1200px] mx-auto h-[calc(100vh-120px)] flex flex-col md:flex-row gap-6 animate-in fade-in duration-300">
      
      {/* Sidebar: Notes List */}
      <div className={`w-full md:w-80 flex flex-col gap-4 ${selectedNoteId ? "hidden md:flex" : "flex"}`}>
        <div className="flex justify-between items-center">
          <h3 className="font-display font-bold text-lg text-white">My Notebooks</h3>
          <button 
            onClick={() => {
              setSelectedNoteId("new");
            }}
            className="text-xs bg-white text-black px-2.5 py-1.5 rounded font-bold cursor-pointer hover:bg-white/95 transition-all"
          >
            + New Node
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-2.5 text-xs text-[#ccc3d8]/40">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search titles/content..."
            className="w-full bg-[#131315] border border-white/5 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#d2bbff]/50"
          />
        </div>

        {/* Notes listings scrolling card */}
        <div className="flex-1 overflow-y-auto glass-card rounded-xl p-2 space-y-1.5 custom-scrollbar h-[300px] md:h-auto">
          {filteredNotes.length === 0 ? (
            <p className="text-center text-xs text-[#ccc3d8]/40 py-12">No nodes found matching filters.</p>
          ) : (
            filteredNotes.map((note) => {
              const ws = workspaces.find(w => w.id === note.workspaceId);
              const isSelected = selectedNoteId === note.id;
              return (
                <div 
                  key={note.id}
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-all border ${
                    isSelected 
                      ? "bg-[#7c3aed]/10 border-[#7c3aed]/40 text-white" 
                      : "bg-transparent border-transparent hover:bg-white/5"
                  }`}
                >
                  <Whisper speaker={<Tooltip>{note.title}</Tooltip>} trigger="hover" placement="top">
                    <h4 className={`text-xs font-semibold truncate ${isSelected ? "text-[#d2bbff]" : "text-[#ccc3d8]"}`}>{note.title}</h4>
                  </Whisper>
                  <p className="text-[10px] text-gray-500 line-clamp-1 mt-1">{note.content || "Empty content block"}</p>
                  <div className="flex justify-between items-center mt-2.5">
                    <span className="text-[8px] font-mono text-[#ccc3d8]/30 uppercase bg-white/5 px-1 rounded">{ws?.name || "Workspace"}</span>
                    <span className="text-[8px] font-mono text-gray-500">{new Date(note.updatedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main workspace writing panel */}
      <div className={`flex-1 glass-card rounded-xl flex flex-col p-6 overflow-hidden h-full ${selectedNoteId ? "flex" : "hidden md:flex"}`}>
        {isCreating ? (
          /* WRITE NOTE SCREEN */
          <form onSubmit={handleCreateNote} className="space-y-4 flex flex-col h-full justify-between">
            <div className="space-y-4 flex-1 flex flex-col">
              <button 
                type="button"
                onClick={() => setSelectedNoteId("")}
                className="md:hidden flex items-center gap-1.5 text-xs text-[#ccc3d8]/80 hover:text-white mb-2 cursor-pointer self-start"
              >
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                <span>Back to Notebooks</span>
              </button>
              <h3 className="font-display font-bold text-base text-[#89ceff]">Drafting Secure Note Block</h3>
              
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Target Workspace</label>
                  <select
                    required
                    value={newWorkspaceId}
                    onChange={(e) => setNewWorkspaceId(e.target.value)}
                    className="w-full bg-[#131315] hover:bg-[#1a1a1c] border border-white/10 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#89ceff]/50 cursor-pointer transition-colors"
                  >
                    <option value="">-- Choose Silo --</option>
                    {workspaces.map(w => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Node Title</label>
                <input
                  type="text"
                  required
                  placeholder="Note Title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[#131315] border border-white/10 rounded p-2.5 text-sm font-semibold text-white focus:outline-none focus:border-white/20"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Content Text Block</label>
                <textarea
                  rows={10}
                  placeholder="Type notes securely here..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-[#131315] border border-white/10 rounded p-2.5 text-xs text-white outline-none resize-none focus:border-white/20 h-[240px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/5 pt-4">
              <button 
                type="button" 
                onClick={() => {
                  if (notes.length > 0) {
                    setSelectedNoteId(notes[0].id);
                  } else {
                    setSelectedNoteId("");
                  }
                }} 
                className="px-4 py-2 text-xs text-[#ccc3d8]/60 hover:text-white"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="bg-[#89ceff] text-slate-950 px-4 py-2 rounded text-xs font-mono font-bold hover:bg-opacity-95 transition-all"
              >
                COMMIT NODE
              </button>
            </div>
          </form>
        ) : activeNote ? (
          /* READ & EDIT ACTIVE NOTE */
          <div className="flex flex-col h-full justify-between space-y-4">
            <div className="space-y-4 flex-1 flex flex-col">
              <button 
                type="button"
                onClick={() => setSelectedNoteId("")}
                className="md:hidden flex items-center gap-1.5 text-xs text-[#ccc3d8]/80 hover:text-white mb-2 cursor-pointer self-start"
              >
                <span className="material-symbols-outlined text-sm">arrow_back</span>
                <span>Back to Notebooks</span>
              </button>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start sm:items-center gap-3 pb-2 border-b border-white/5">
                <div>
                  <h4 className="font-display font-semibold text-sm text-[#89ceff]">Secure Note Editor</h4>
                  <span className="text-[9px] font-mono uppercase text-[#ccc3d8]/40 tracking-wider whitespace-nowrap block truncate max-w-[200px] sm:max-w-none">WORKSPACE SANDBOX ENVIRONMENT</span>
                </div>
                
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <button 
                    onClick={handleUpdateActiveNote}
                    disabled={!hasUnsavedChanges}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      hasUnsavedChanges 
                        ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400" 
                        : "bg-white/5 text-[#ccc3d8]/30 border border-white/5 cursor-not-allowed"
                    }`}
                    title="Commit edits to database"
                  >
                    <span className="material-symbols-outlined text-xs">save</span>
                    <span>Save Note</span>
                  </button>

                  <button 
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this note permanently?")) {
                        deleteNote(activeNote.id);
                        setSelectedNoteId("");
                      }
                    }}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-400 hover:text-rose-300 border border-rose-500/20 cursor-pointer flex items-center justify-center transition-all"
                    title="Delete Node"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              </div>

              {/* Title Input Field */}
              <div>
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Note Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={handleUpdateActiveNote}
                  placeholder="Note Title"
                  className="w-full bg-[#131315]/50 border border-white/10 rounded-lg p-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#89ceff]/50 focus:ring-1 focus:ring-[#89ceff]/30"
                />
              </div>

              {/* Silo Workspace Selection & Info */}
              <div className="flex flex-wrap gap-4 items-center justify-between bg-white/[0.02] border border-white/5 rounded-xl p-3">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase text-[#ccc3d8]/50">Assigned Silo:</span>
                  <select
                    value={activeNote.workspaceId}
                    onChange={async (e) => {
                      await updateNote(activeNote.id, { workspaceId: e.target.value });
                    }}
                    className="bg-[#131315] hover:bg-[#1a1a1c] border border-white/10 rounded-xl px-2.5 py-1 text-xs text-[#d2bbff] focus:outline-none focus:border-[#89ceff]/50 cursor-pointer transition-colors font-semibold"
                  >
                    {workspaces.map(w => (
                      <option key={w.id} value={w.id} className="bg-[#131315] text-white font-sans">{w.name}</option>
                    ))}
                  </select>
                </div>
                <span className="text-[9px] font-mono text-gray-500">Updated: {new Date(activeNote.updatedAt).toLocaleString()}</span>
              </div>

              {/* Content Textarea Field */}
              <div className="flex-1 flex flex-col">
                <label className="block text-[10px] font-mono uppercase text-[#ccc3d8]/40 mb-1">Content Text Block</label>
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  onBlur={handleUpdateActiveNote}
                  className="w-full bg-[#131315]/50 border border-white/10 rounded-lg p-3 text-xs leading-relaxed text-[#ccc3d8] focus:outline-none focus:border-[#89ceff]/50 focus:ring-1 focus:ring-[#89ceff]/30 resize-none flex-1 min-h-[180px]"
                  placeholder="Secure note contents here..."
                />
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 flex justify-between items-center text-[10px] font-mono text-[#ccc3d8]/40">
              <span>SECURED VAULT STORAGE ID: {activeNote.id.toUpperCase()}</span>
              <span className={hasUnsavedChanges ? "text-amber-400 font-bold" : "text-emerald-400"}>
                {hasUnsavedChanges ? "● UNSAVED CHANGES" : "✓ AUTO-SAVED SECURELY"}
              </span>
            </div>
          </div>
        ) : (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center text-center h-full gap-4">
            <div className="w-12 h-12 rounded-full bg-[#ccc3d8]/5 flex items-center justify-center text-gray-500">
              <span className="material-symbols-outlined text-xl">description</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">No node selected</p>
              <p className="text-xs text-[#ccc3d8]/40 mt-1 max-w-[250px]">Choose a note from the left side panel or generate a new digital canvas node.</p>
            </div>
            <button 
              onClick={() => setSelectedNoteId("new")}
              className="mt-2 bg-[#d2bbff] text-slate-950 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold"
            >
              CREATE SECURE NODE
            </button>
          </div>
        )}
      </div>

    </div>
  );
};
