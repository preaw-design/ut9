import React, { useState, useEffect, useMemo, useRef } from 'react';
import { PlaceData, User, UserRole, PlaceStatus, LocationHierarchyNode, HierarchyChangeLog } from './types';
import { StorageService } from './services/storageService';
import { DAYS_OF_WEEK_TH } from './constants';
import { GreetingHeader } from './components/GreetingHeader';
import { MapOverview } from './components/MapOverview';
import { Search, MapPin, Plus, User as UserIcon, LogOut, Check, X, Camera, Edit2, Info, ChevronRight, AlertCircle, RefreshCw, History, RotateCcw, FileWarning, Download, Upload, Database } from 'lucide-react';

// --- Helper Components ---

const Badge = ({ status }: { status: PlaceStatus }) => {
  switch (status) {
    case PlaceStatus.APPROVED:
      return <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-700 font-medium">อนุมัติแล้ว</span>;
    case PlaceStatus.PENDING_ADD:
      return <span className="px-2 py-0.5 rounded text-xs bg-yellow-100 text-yellow-700 font-medium">รออนุมัติ (เพิ่ม)</span>;
    case PlaceStatus.PENDING_EDIT:
      return <span className="px-2 py-0.5 rounded text-xs bg-orange-100 text-orange-700 font-medium">รออนุมัติ (แก้ไข)</span>;
    default:
      return null;
  }
};

const CascadingSelect = ({ 
  rootNodes, 
  onChange, 
  valuePath,
  onAddNode,
  currentUser,
  onRenameNode
}: { 
  rootNodes: LocationHierarchyNode[], 
  onChange: (path: string[]) => void, 
  valuePath: string[],
  onAddNode: (parentNodeId: string | null, name: string, type: any) => void,
  currentUser: User | null,
  onRenameNode: (nodeId: string, currentName: string) => void
}) => {
  // Logic to render select inputs dynamically based on depth
  const selects = [];
  let currentNodes: LocationHierarchyNode[] | undefined = rootNodes;
  
  // Track parent ID for the "Next" level.
  let currentParentId: string | null = null;
  
  const maxLevels = valuePath.length + 1;

  for (let i = 0; i < maxLevels; i++) {
    // If no nodes at this level (and it's not the root), stop.
    if (i > 0 && (!currentNodes || currentNodes.length === 0)) break;
    
    const currentLevel = i;
    const selectedValueName = valuePath[currentLevel] || '';
    
    // Find the actual node object for the selected value to get its ID and children
    const selectedNode = currentNodes?.find(n => n.name === selectedValueName);

    // Prepare options for this level
    const options = currentNodes?.map(node => ({
        id: node.id,
        name: node.name,
        status: node.status
    })) || [];

    // Capture the parent ID for the current level (to pass to onAddNode)
    const parentIdForThisLevel = currentParentId;
    const isAdmin = currentUser?.role === UserRole.ADMIN;

    selects.push(
      <div key={currentLevel} className="mb-3 p-3 bg-gray-50 rounded-lg border border-gray-100">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {currentLevel === 0 ? 'ประตู/โซนหลัก' : `ตัวเลือกย่อยลำดับที่ ${currentLevel}`}
        </label>
        <div className="flex gap-2">
            <select
            className="flex-1 border-gray-300 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 p-2 border text-sm"
            value={selectedValueName}
            onChange={(e) => {
                const newVal = e.target.value;
                if (newVal === '__ADD_NEW__') {
                    // Trigger add logic
                    const name = prompt(`ระบุชื่อสำหรับตัวเลือกย่อยลำดับที่ ${currentLevel} :`);
                    if (name) {
                        const types = ['GATE', 'ZONE', 'SOI', 'SUB_SOI', 'SIDE'];
                        const type = types[Math.min(i, types.length - 1)];
                        onAddNode(parentIdForThisLevel, name, type);
                    }
                } else {
                    const newPath = [...valuePath.slice(0, currentLevel)];
                    if(newVal) newPath.push(newVal);
                    onChange(newPath);
                }
            }}
            >
            <option value="">-- เลือก --</option>
            {options.map((node) => (
                <option key={node.id} value={node.name}>
                    {node.name} {node.status !== PlaceStatus.APPROVED ? '(รออนุมัติ)' : ''}
                </option>
            ))}
            <option value="__ADD_NEW__" className="font-bold text-blue-600">+ เพิ่มรายการใหม่...</option>
            </select>
            
            {/* Admin Rename Button */}
            {isAdmin && selectedValueName && selectedNode && selectedNode.id && (
                <button 
                    type="button"
                    onClick={() => onRenameNode(selectedNode.id!, selectedNode.name)}
                    className="p-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                    title="แก้ไขชื่อหมวดหมู่ (Admin)"
                >
                    <Edit2 size={16} />
                </button>
            )}
        </div>
        {selectedNode && selectedNode.status !== PlaceStatus.APPROVED && (
             <div className="text-[10px] text-orange-500 mt-1 flex items-center gap-1">
                <AlertCircle size={10}/> ตัวเลือกนี้รอแอดมินอนุมัติ
             </div>
        )}
      </div>
    );

    if (selectedNode) {
      currentNodes = selectedNode.children;
      currentParentId = selectedNode.id || null;
    } else {
      currentNodes = undefined;
      currentParentId = null;
    }
  }

  return <div>{selects}</div>;
};

// --- Main App Component ---

const App: React.FC = () => {
  // Global State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [places, setPlaces] = useState<PlaceData[]>([]);
  const [hierarchy, setHierarchy] = useState<LocationHierarchyNode[]>([]);
  const [hierarchyLogs, setHierarchyLogs] = useState<HierarchyChangeLog[]>([]);
  const [view, setView] = useState<'HOME' | 'ADD' | 'LOGIN' | 'REGISTER' | 'ADMIN' | 'PROFILE'>('HOME');
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterGate, setFilterGate] = useState('');
  const [showIncompleteOnly, setShowIncompleteOnly] = useState(false);

  // Form State
  const [editingPlace, setEditingPlace] = useState<PlaceData | null>(null);
  
  // Effects
  useEffect(() => {
    setCurrentUser(StorageService.getCurrentUser());
    setPlaces(StorageService.getPlaces());
    setHierarchy(StorageService.getHierarchy());
    setHierarchyLogs(StorageService.getHierarchyLogs());
  }, []);

  const refreshData = () => {
    setPlaces(StorageService.getPlaces());
    setHierarchy(StorageService.getHierarchy());
    setHierarchyLogs(StorageService.getHierarchyLogs());
  };

  // Actions
  const handleLogin = (user: User) => {
    StorageService.setCurrentUser(user);
    setCurrentUser(user);
    setView('HOME');
  };

  const handleLogout = () => {
    StorageService.setCurrentUser(null);
    setCurrentUser(null);
    setView('HOME');
  };

  const handleDelete = (id: string) => {
    if (confirm('ยืนยันการลบข้อมูลนี้?')) {
      StorageService.deletePlace(id);
      refreshData();
    }
  };

  const handleApprove = (place: PlaceData) => {
    if (place.originalId && place.status === PlaceStatus.PENDING_EDIT) {
        StorageService.deletePlace(place.originalId); // Remove old version
    }
    const approvedPlace = { ...place, status: PlaceStatus.APPROVED, originalId: undefined };
    StorageService.savePlace(approvedPlace);
    refreshData();
  };

  const handleReject = (id: string) => {
      StorageService.deletePlace(id);
      refreshData();
  };

  // Hierarchy Actions
  const handleAddHierarchyNode = (parentId: string | null, name: string, type: any) => {
      const newNode: LocationHierarchyNode = {
          id: `node-${Date.now()}`,
          name,
          type,
          children: [],
          status: PlaceStatus.PENDING_ADD,
          submittedBy: currentUser?.username || 'Guest'
      };
      StorageService.addHierarchyNode(parentId, newNode);
      refreshData();
  };

  const handleApproveNode = (id: string) => {
      StorageService.approveHierarchyNode(id);
      refreshData();
  };

  const handleRejectNode = (id: string) => {
      StorageService.deleteHierarchyNode(id);
      refreshData();
  };

  const handleRenameNode = (nodeId: string, currentName: string) => {
      const newName = prompt(`เปลี่ยนชื่อจาก "${currentName}" เป็น:`, currentName);
      if (newName && newName !== currentName) {
          StorageService.updateHierarchyNodeName(nodeId, newName, currentUser?.username || 'Admin');
          refreshData();
      }
  };

  const handleRevertChange = (logId: string) => {
      if(confirm('ต้องการย้อนกลับการแก้ไขนี้ใช่หรือไม่?')) {
          StorageService.revertHierarchyChange(logId);
          refreshData();
      }
  };

  // Backup & Restore Actions
  const handleExportData = () => {
      const dataStr = StorageService.createBackup();
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      const exportFileDefaultName = `unidelivery_backup_${new Date().toISOString().slice(0,10)}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          const content = event.target?.result as string;
          if (confirm('คำเตือน: การนำเข้าข้อมูลจะทับข้อมูลปัจจุบันทั้งหมด คุณแน่ใจหรือไม่?')) {
              const success = StorageService.restoreBackup(content);
              if (success) {
                  alert('นำเข้าข้อมูลสำเร็จ! ระบบจะรีโหลด');
                  window.location.reload();
              } else {
                  alert('ไฟล์ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบไฟล์');
              }
          }
      };
      reader.readAsText(file);
      // Reset input
      e.target.value = '';
  };

  // Views Rendering
  const renderHome = () => {
    const filteredPlaces = places.filter(p => {
        const isOwner = currentUser && p.submittedBy === currentUser.username;
        const isAdmin = currentUser?.role === UserRole.ADMIN;
        const isVisible = p.status === PlaceStatus.APPROVED || isOwner || isAdmin;
        
        if (!isVisible) return false;
        
        // Filter Incomplete
        if (showIncompleteOnly && !p.isIncomplete) return false;

        const userAlias = currentUser?.personalAliases?.[p.id];
        const searchTarget = `${p.name} ${userAlias || ''} ${p.gate} ${p.soi || ''}`.toLowerCase();
        const matchesSearch = searchTarget.includes(searchQuery.toLowerCase());
        const matchesGate = filterGate ? p.gate === filterGate : true;

        return matchesSearch && matchesGate;
    });

    return (
      <div className="pb-24">
        <GreetingHeader />
        
        <MapOverview onSelectGate={(g) => { setFilterGate(g); window.scrollTo({top: 500, behavior: 'smooth'}); }} />

        {/* Filters */}
        <div className="sticky top-0 z-20 bg-gray-50 pt-2 pb-4 shadow-sm">
           <div className="flex gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="ค้นหา ชื่อ, ซอย, ตึก..." 
                  className="w-full pl-10 pr-4 py-2 rounded-xl border-gray-200 shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              {filterGate && (
                  <button onClick={() => setFilterGate('')} className="px-3 py-2 bg-red-100 text-red-600 rounded-xl text-xs font-bold whitespace-nowrap">
                      ล้าง: {filterGate}
                  </button>
              )}
           </div>
           
           {/* Incomplete Filter Toggle */}
           <div className="flex justify-end px-1">
                <button 
                    onClick={() => setShowIncompleteOnly(!showIncompleteOnly)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${showIncompleteOnly ? 'bg-orange-100 border-orange-300 text-orange-800' : 'bg-white border-gray-300 text-gray-600'}`}
                >
                    <FileWarning size={12} />
                    {showIncompleteOnly ? 'แสดงทั้งหมด' : 'แสดงเฉพาะที่ข้อมูลไม่ครบ'}
                </button>
           </div>
        </div>

        {/* List */}
        <div className="space-y-4">
          {filteredPlaces.length === 0 ? (
             <div className="text-center py-10 text-gray-400">ไม่พบข้อมูล</div>
          ) : (
             filteredPlaces.map(place => (
               <PlaceCard 
                  key={place.id} 
                  place={place} 
                  currentUser={currentUser} 
                  onEdit={() => { setEditingPlace(place); setView('ADD'); }}
                  onDelete={() => handleDelete(place.id)}
               />
             ))
          )}
        </div>

        {/* FAB */}
        <button 
          onClick={() => { setEditingPlace(null); setView('ADD'); }}
          className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-xl flex items-center justify-center hover:bg-blue-700 transition transform hover:scale-105 z-30"
        >
          <Plus size={28} />
        </button>
      </div>
    );
  };

  const renderAddEdit = () => {
     return <PlaceForm 
        existingData={editingPlace} 
        currentUser={currentUser}
        hierarchy={hierarchy}
        onClose={() => setView('HOME')}
        onSave={(data) => {
            StorageService.savePlace(data);
            refreshData();
            setView('HOME');
        }}
        onAddHierarchyNode={handleAddHierarchyNode}
        onRenameNode={handleRenameNode}
     />;
  };

  const renderAdmin = () => {
    if (currentUser?.role !== UserRole.ADMIN) return <div className="p-4 text-red-500">Access Denied</div>;
    
    const pendingPlaces = places.filter(p => p.status !== PlaceStatus.APPROVED);
    
    // Flatten hierarchy to find pending nodes
    const getPendingNodes = (nodes: LocationHierarchyNode[]): LocationHierarchyNode[] => {
        let pending: LocationHierarchyNode[] = [];
        nodes.forEach(n => {
            if (n.status !== PlaceStatus.APPROVED) pending.push(n);
            if (n.children) pending = [...pending, ...getPendingNodes(n.children)];
        });
        return pending;
    };
    const pendingNodes = getPendingNodes(hierarchy);

    return (
      <div className="p-4 pb-24">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">ผู้ดูแลระบบ (Admin)</h2>
        
        {/* Backup & Restore */}
        <div className="bg-white rounded-xl shadow p-4 mb-6 border-l-4 border-gray-600">
            <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                 <Database size={20} /> ฐานข้อมูลและระบบ (Backup)
            </h3>
            <p className="text-sm text-gray-500 mb-4">
                ดาวน์โหลดไฟล์ข้อมูล (.json) เพื่อนำไปใช้กับเครื่องอื่น หรือเพื่อสำรองข้อมูล (รวมถึงโครงสร้างหมวดหมู่, ผู้ใช้งาน, และสถานที่ทั้งหมด)
            </p>
            <div className="flex gap-3">
                <button 
                    onClick={handleExportData}
                    className="flex-1 py-2 bg-gray-700 text-white rounded-lg flex items-center justify-center gap-2 hover:bg-gray-800 transition"
                >
                    <Download size={16} /> ส่งออก (Export)
                </button>
                <label className="flex-1 py-2 bg-gray-100 text-gray-700 border border-gray-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-gray-200 transition">
                    <Upload size={16} /> นำเข้า (Import)
                    <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
                </label>
            </div>
        </div>

        {/* Hierarchy Logs */}
        <div className="bg-white rounded-xl shadow p-4 mb-6 border-l-4 border-blue-500">
             <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                 <History size={20} /> ประวัติการแก้ไขหมวดหมู่
             </h3>
             {hierarchyLogs.length === 0 ? (
                 <p className="text-gray-500 text-sm">ยังไม่มีประวัติการแก้ไข</p>
             ) : (
                 <div className="max-h-60 overflow-y-auto space-y-2">
                     {hierarchyLogs.map(log => (
                         <div key={log.id} className="text-sm bg-blue-50 p-2 rounded flex justify-between items-center">
                             <div>
                                 <span className="font-semibold text-gray-600 line-through mr-2">{log.oldName}</span>
                                 <ChevronRight size={14} className="inline text-gray-400"/>
                                 <span className="font-bold text-blue-700 ml-2">{log.newName}</span>
                                 <div className="text-[10px] text-gray-400">
                                     โดย {log.changedBy} • {new Date(log.timestamp).toLocaleString('th-TH')}
                                 </div>
                             </div>
                             <button 
                                onClick={() => handleRevertChange(log.id)}
                                className="px-2 py-1 bg-white border border-blue-200 text-blue-600 text-xs rounded shadow-sm flex items-center gap-1 hover:bg-blue-100"
                            >
                                <RotateCcw size={12}/> ย้อนกลับ
                             </button>
                         </div>
                     ))}
                 </div>
             )}
        </div>

        {/* Pending Hierarchy Nodes */}
        <div className="bg-white rounded-xl shadow p-4 mb-6 border-l-4 border-purple-500">
            <h3 className="font-bold text-lg mb-2">คำร้องขอเพิ่มโซน/ซอย ({pendingNodes.length})</h3>
            {pendingNodes.length === 0 ? (
                <p className="text-gray-500 text-sm">ไม่มีรายการเพิ่มโซนใหม่</p>
            ) : (
                <div className="space-y-3">
                    {pendingNodes.map(node => (
                        <div key={node.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border">
                            <div>
                                <span className="font-bold text-gray-800">{node.name}</span>
                                <span className="ml-2 text-xs text-gray-500 bg-gray-200 px-1 rounded">{node.type}</span>
                                <p className="text-xs text-gray-400">โดย: {node.submittedBy || 'Unknown'}</p>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => handleApproveNode(node.id!)} className="p-1.5 bg-green-500 text-white rounded hover:bg-green-600"><Check size={14}/></button>
                                <button onClick={() => handleRejectNode(node.id!)} className="p-1.5 bg-red-500 text-white rounded hover:bg-red-600"><X size={14}/></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>

        {/* Pending Places */}
        <div className="bg-white rounded-xl shadow p-4 mb-6 border-l-4 border-yellow-500">
            <h3 className="font-bold text-lg mb-2">คำร้องขอสถานที่ ({pendingPlaces.length})</h3>
            {pendingPlaces.length === 0 ? (
                <p className="text-gray-500 text-sm">ไม่มีรายการรอตรวจสอบ</p>
            ) : (
                <div className="space-y-4">
                    {pendingPlaces.map(p => (
                        <div key={p.id} className="border border-yellow-200 bg-yellow-50 rounded-lg p-4">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-bold">{p.name}</h4>
                                        <Badge status={p.status} />
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                        {p.status === PlaceStatus.PENDING_EDIT ? 'แก้ไขจากรายการเดิม' : 'เพิ่มใหม่'} โดย: {p.submittedBy}
                                    </p>
                                    <p className="text-sm mt-2">{p.gate} {'>'} {p.mainRoad || '-'} {'>'} {p.soi || '-'}</p>
                                    {p.isIncomplete && (
                                        <span className="inline-block mt-2 px-2 py-0.5 rounded text-[10px] bg-red-100 text-red-600 font-bold border border-red-200">
                                            ข้อมูลไม่ครบ
                                        </span>
                                    )}
                                </div>
                                <div className="flex gap-2">
                                    <button onClick={() => handleApprove(p)} className="p-2 bg-green-500 text-white rounded-lg hover:bg-green-600"><Check size={16}/></button>
                                    <button onClick={() => handleReject(p.id)} className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600"><X size={16}/></button>
                                </div>
                            </div>
                            
                            {/* Comparison for Edit */}
                            {p.status === PlaceStatus.PENDING_EDIT && p.originalId && (
                                <div className="mt-3 pt-3 border-t border-yellow-200">
                                    <p className="text-xs font-bold text-gray-600 mb-1">เทียบกับข้อมูลเดิม:</p>
                                    {(() => {
                                        const original = places.find(o => o.id === p.originalId);
                                        if(!original) return <span className="text-red-500 text-xs">หาข้อมูลเดิมไม่เจอ (อาจถูกลบไปแล้ว)</span>;
                                        return (
                                            <div className="text-xs text-gray-500">
                                                <p>ชื่อ: {original.name}</p>
                                                <p>ที่อยู่: {original.gate} / {original.soi}</p>
                                            </div>
                                        )
                                    })()}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>

        <button onClick={() => setView('HOME')} className="w-full py-3 bg-gray-200 rounded-xl font-bold">กลับหน้าหลัก</button>
      </div>
    );
  };

  const renderProfile = () => {
      if(!currentUser) return null;
      return (
          <div className="p-4">
              <h2 className="text-2xl font-bold mb-4">โปรไฟล์สมาชิก</h2>
              <div className="bg-white p-6 rounded-xl shadow-sm mb-4">
                  <div className="flex items-center gap-4 mb-4">
                      <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                          <UserIcon size={32} />
                      </div>
                      <div>
                          <h3 className="font-bold text-xl">{currentUser.username}</h3>
                          <p className="text-gray-500 capitalize">{currentUser.role === UserRole.ADMIN ? 'ผู้ดูแลระบบ' : 'สมาชิกทั่วไป'}</p>
                      </div>
                  </div>
                  <div className="border-t pt-4">
                      <h4 className="font-bold mb-2">บันทึกช่วยจำ (Alias) ของฉัน</h4>
                      {(!currentUser.personalAliases || Object.keys(currentUser.personalAliases).length === 0) ? (
                          <p className="text-sm text-gray-400">ยังไม่มีการบันทึกชื่อย่อสถานที่</p>
                      ) : (
                          <ul className="text-sm space-y-2">
                              {Object.entries(currentUser.personalAliases).map(([id, alias]) => {
                                  const placeName = places.find(p => p.id === id)?.name || 'สถานที่ที่ถูกลบ';
                                  return (
                                      <li key={id} className="flex justify-between bg-gray-50 p-2 rounded">
                                          <span>{alias}</span>
                                          <span className="text-gray-400 text-xs">({placeName})</span>
                                      </li>
                                  )
                              })}
                          </ul>
                      )}
                  </div>
              </div>
              <button onClick={handleLogout} className="w-full py-3 bg-red-50 text-red-600 rounded-xl font-bold border border-red-100 flex items-center justify-center gap-2">
                  <LogOut size={18} /> ออกจากระบบ
              </button>
              <button onClick={() => setView('HOME')} className="w-full mt-3 py-3 text-gray-500 font-medium">กลับหน้าหลัก</button>
          </div>
      )
  };

  const renderAuth = (isRegister: boolean) => {
    return <AuthForm isRegister={isRegister} onBack={() => setView('HOME')} onSuccess={handleLogin} />;
  };

  // Main Render
  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto shadow-2xl relative overflow-x-hidden">
      {/* Navbar */}
      <nav className="bg-white px-4 py-3 shadow-sm flex justify-between items-center sticky top-0 z-50">
        <div className="font-bold text-xl text-blue-700 flex items-center gap-2" onClick={() => setView('HOME')}>
          <MapPin className="text-blue-500" /> UniDelivery
        </div>
        <div>
          {currentUser ? (
             <div className="flex gap-2">
                {currentUser.role === UserRole.ADMIN && (
                    <button onClick={() => setView('ADMIN')} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
                        <span className="font-bold text-xs">9999</span>
                    </button>
                )}
                <button onClick={() => setView('PROFILE')} className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100">
                    <UserIcon size={20} />
                </button>
             </div>
          ) : (
             <button onClick={() => setView('LOGIN')} className="text-sm font-bold text-blue-600 px-3 py-1 bg-blue-50 rounded-lg">
                เข้าสู่ระบบ
             </button>
          )}
        </div>
      </nav>

      <main className="p-4">
        {view === 'HOME' && renderHome()}
        {view === 'ADD' && renderAddEdit()}
        {view === 'LOGIN' && renderAuth(false)}
        {view === 'REGISTER' && renderAuth(true)}
        {view === 'ADMIN' && renderAdmin()}
        {view === 'PROFILE' && renderProfile()}
      </main>
    </div>
  );
};

// --- Sub Components ---

const PlaceCard: React.FC<{ place: PlaceData, currentUser: User | null, onEdit: () => void, onDelete: () => void }> = ({ place, currentUser, onEdit, onDelete }) => {
    const [expanded, setExpanded] = useState(false);
    const [aliasInput, setAliasInput] = useState('');
    const [showAliasForm, setShowAliasForm] = useState(false);

    const isAdmin = currentUser?.role === UserRole.ADMIN;
    const isOwner = currentUser?.username === place.submittedBy;
    const personalAlias = currentUser?.personalAliases?.[place.id];

    const saveAlias = () => {
        if(currentUser) {
            StorageService.updatePersonalAlias(currentUser.username, place.id, aliasInput);
            setShowAliasForm(false);
            window.location.reload(); // Simple reload to reflect state in main app for now or use context
        }
    };

    return (
        <div className={`bg-white rounded-xl shadow-sm border ${place.status !== PlaceStatus.APPROVED ? 'border-yellow-300' : 'border-gray-100'} overflow-hidden transition-all duration-300`}>
            {/* Header */}
            <div className="p-4 cursor-pointer" onClick={() => setExpanded(!expanded)}>
                <div className="flex justify-between items-start">
                    <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                             <h3 className="font-bold text-lg text-gray-800">{place.name}</h3>
                             <Badge status={place.status} />
                             {place.isIncomplete && (
                                 <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] bg-red-100 text-red-600 font-bold border border-red-200">
                                     <FileWarning size={10} /> ข้อมูลไม่ครบ
                                 </span>
                             )}
                        </div>
                        {personalAlias && <div className="text-xs font-bold text-blue-600 bg-blue-50 inline-block px-1.5 py-0.5 rounded mb-1">ชื่อย่อ: {personalAlias}</div>}
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                           <MapPin size={14} className="text-gray-400" /> {place.gate} {place.soi ? ` > ${place.soi}` : ''}
                        </p>
                    </div>
                    {place.images && place.images.length > 0 && (
                        <img src={place.images[0]} alt="thumbnail" className="w-16 h-16 object-cover rounded-lg bg-gray-100" />
                    )}
                </div>
                
                {place.status !== PlaceStatus.APPROVED && (
                    <div className="mt-2 text-xs text-orange-600 bg-orange-50 p-2 rounded">
                        * รอแอดมินตรวจสอบ (แต่ข้อมูลแสดงผลให้เห็นเพื่อประโยชน์ของผู้ใช้)
                    </div>
                )}
            </div>

            {/* Expanded Details */}
            {expanded && (
                <div className="px-4 pb-4 border-t border-gray-100 pt-3 bg-gray-50/50">
                    <div className="grid gap-2 text-sm text-gray-700 mb-4">
                        <p><span className="font-semibold">ประตู:</span> {place.gate}</p>
                        {place.mainRoad && <p><span className="font-semibold">ถนนหลัก:</span> {place.mainRoad}</p>}
                        {place.soi && <p><span className="font-semibold">ซอย:</span> {place.soi}</p>}
                        {place.subSoi && <p><span className="font-semibold">ซอยย่อย:</span> {place.subSoi}</p>}
                        {place.side && <p><span className="font-semibold">ฝั่ง/ด้าน:</span> {place.side}</p>}
                        {place.houseNumber && <p><span className="font-semibold">บ้านเลขที่:</span> {place.houseNumber}</p>}
                        {place.coordinates && (
                             <p className="flex items-center gap-1">
                                 <span className="font-semibold">พิกัด GPS:</span> 
                                 <a 
                                    href={`https://www.google.com/maps/search/?api=1&query=${place.coordinates.lat},${place.coordinates.lng}`} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="text-blue-600 underline flex items-center"
                                >
                                     {place.coordinates.lat.toFixed(5)}, {place.coordinates.lng.toFixed(5)}
                                     <MapPin size={12} className="ml-1"/>
                                </a>
                             </p>
                        )}
                        {place.note && <div className="bg-yellow-50 p-2 rounded border border-yellow-100 text-yellow-800 mt-1"><span className="font-semibold">หมายเหตุ:</span> {place.note}</div>}
                    </div>

                    {place.images.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
                            {place.images.map((img, idx) => (
                                <img key={idx} src={img} className="h-24 rounded-lg shadow-sm border" alt={`img-${idx}`} />
                            ))}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex flex-wrap gap-2 mt-2">
                        {/* Member Alias Feature */}
                        {currentUser && (
                            <div className="w-full mb-2">
                                {showAliasForm ? (
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            placeholder="ตั้งชื่อสั้นๆ สำหรับคุณ" 
                                            className="flex-1 text-sm p-2 rounded border"
                                            value={aliasInput}
                                            onChange={e => setAliasInput(e.target.value)}
                                        />
                                        <button onClick={saveAlias} className="bg-blue-600 text-white text-xs px-3 rounded">บันทึก</button>
                                        <button onClick={() => setShowAliasForm(false)} className="text-gray-500 text-xs px-2">ยกเลิก</button>
                                    </div>
                                ) : (
                                    <button onClick={() => setShowAliasForm(true)} className="text-xs text-blue-600 underline">
                                        {personalAlias ? 'แก้ไขชื่อย่อส่วนตัว' : '+ เพิ่มชื่อย่อส่วนตัว (สำหรับฉัน)'}
                                    </button>
                                )}
                            </div>
                        )}

                        <button 
                            onClick={onEdit}
                            className="flex-1 bg-white border border-gray-300 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center justify-center gap-2"
                        >
                            <Edit2 size={16} /> แก้ไขข้อมูล
                        </button>
                        
                        {isAdmin && (
                            <button 
                                onClick={onDelete}
                                className="flex-1 bg-red-50 border border-red-200 text-red-600 py-2 rounded-lg text-sm font-medium hover:bg-red-100 flex items-center justify-center gap-2"
                            >
                                <LogOut size={16} /> ลบ (Admin)
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

const PlaceForm: React.FC<{ 
    existingData: PlaceData | null, 
    currentUser: User | null, 
    hierarchy: LocationHierarchyNode[],
    onClose: () => void, 
    onSave: (data: PlaceData) => void,
    onAddHierarchyNode: (pid: string|null, n:string, t:any) => void,
    onRenameNode: (nodeId: string, currentName: string) => void
}> = ({ existingData, currentUser, hierarchy, onClose, onSave, onAddHierarchyNode, onRenameNode }) => {
    
    // Form State
    const [name, setName] = useState(existingData?.name || '');
    const [houseNumber, setHouseNumber] = useState(existingData?.houseNumber || '');
    const [note, setNote] = useState(existingData?.note || '');
    const [images, setImages] = useState<string[]>(existingData?.images || []);
    const [coords, setCoords] = useState<{lat: number, lng: number} | undefined>(existingData?.coordinates);
    const [isIncomplete, setIsIncomplete] = useState(existingData?.isIncomplete || false);
    const [loadingLocation, setLoadingLocation] = useState(false);
    
    // Hierarchy Path State: [Gate, Zone, Soi, SubSoi, Side]
    const [path, setPath] = useState<string[]>([]);
    
    useEffect(() => {
        if (existingData) {
            // Reconstruct path array for the cascading select
            const p = [];
            if(existingData.gate) p.push(existingData.gate);
            if(existingData.mainRoad) p.push(existingData.mainRoad);
            if(existingData.soi) p.push(existingData.soi);
            if(existingData.subSoi) p.push(existingData.subSoi);
            if(existingData.side) p.push(existingData.side);
            setPath(p);
            setCoords(existingData.coordinates);
            setIsIncomplete(existingData.isIncomplete || false);
        }
    }, [existingData]);

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                setImages(prev => [...prev, base64String].slice(0, 5)); // Limit to 5
            };
            reader.readAsDataURL(file);
        }
    };

    const handleGetLocation = () => {
        if (!navigator.geolocation) {
            alert('เบราว์เซอร์ของคุณไม่รองรับการระบุตำแหน่ง');
            return;
        }
        setLoadingLocation(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude
                });
                setLoadingLocation(false);
            },
            (err) => {
                alert('ไม่สามารถระบุตำแหน่งได้ กรุณาเปิด GPS หรืออนุญาตการเข้าถึง');
                setLoadingLocation(false);
                console.error(err);
            },
            { enableHighAccuracy: true }
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Map path back to specific fields
        const newData: PlaceData = {
            id: existingData?.status === PlaceStatus.PENDING_EDIT ? existingData.id : (existingData ? `temp-${Date.now()}` : `place-${Date.now()}`),
            originalId: existingData?.status === PlaceStatus.APPROVED ? existingData.id : existingData?.originalId,
            name,
            houseNumber,
            note,
            images,
            coordinates: coords,
            isIncomplete,
            gate: path[0] || '',
            mainRoad: path[1] || undefined,
            soi: path[2] || undefined,
            subSoi: path[3] || undefined,
            side: path[4] || undefined, // This is approximate based on depth
            // In a real app, we would match nodes to types explicitly. 
            // Here we assume the depth corresponds roughly to the hierarchy for display.
            status: currentUser?.role === UserRole.ADMIN ? PlaceStatus.APPROVED : (existingData ? PlaceStatus.PENDING_EDIT : PlaceStatus.PENDING_ADD),
            submittedBy: currentUser?.username || 'Guest',
            timestamp: Date.now()
        };

        // If editing an approved item as a user, we generate a NEW ID for the pending request
        // but link it via originalId
        if (existingData && existingData.status === PlaceStatus.APPROVED && currentUser?.role !== UserRole.ADMIN) {
            newData.id = `req-${Date.now()}`;
            newData.originalId = existingData.id;
        }

        onSave(newData);
    };

    return (
        <div className="bg-white min-h-screen pb-20 relative">
             <div className="sticky top-0 bg-white border-b px-4 py-3 flex items-center justify-between z-10">
                <button onClick={onClose} className="text-gray-500 font-medium">ยกเลิก</button>
                <h2 className="font-bold text-lg">{existingData ? 'แก้ไขข้อมูล' : 'เพิ่มสถานที่ใหม่'}</h2>
                <button onClick={handleSubmit} className="text-blue-600 font-bold">บันทึก</button>
            </div>

            <div className="p-4 space-y-6">
                
                {/* Location Picker */}
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                    <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2"><MapPin size={18}/> ระบุตำแหน่ง</h3>
                    <CascadingSelect 
                        rootNodes={hierarchy} 
                        valuePath={path}
                        onChange={setPath}
                        onAddNode={onAddHierarchyNode}
                        currentUser={currentUser}
                        onRenameNode={onRenameNode}
                    />
                     <div className="mt-3 flex items-center justify-between">
                         <button 
                            type="button" 
                            onClick={handleGetLocation}
                            disabled={loadingLocation}
                            className={`text-xs px-3 py-2 rounded-lg flex items-center gap-2 transition ${coords ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                        >
                            {loadingLocation ? <RefreshCw size={14} className="animate-spin"/> : <Info size={14}/>} 
                            {coords ? 'อัปเดตพิกัด GPS' : 'ใช้พิกัดปัจจุบัน (GPS)'}
                        </button>
                        {coords && (
                            <span className="text-xs text-gray-500 font-mono">
                                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                            </span>
                        )}
                     </div>
                </div>

                {/* Details */}
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อสถานที่ (เช่น ชื่อหอ, ชื่อร้าน)</label>
                        <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full border p-3 rounded-lg" placeholder="ระบุชื่อสถานที่" required />
                    </div>
                    <div>
                         <label className="block text-sm font-medium text-gray-700 mb-1">บ้านเลขที่</label>
                        <input type="text" value={houseNumber} onChange={e => setHouseNumber(e.target.value)} className="w-full border p-3 rounded-lg" placeholder="ถ้ามี" />
                    </div>
                     <div>
                         <label className="block text-sm font-medium text-gray-700 mb-1">หมายเหตุ / จุดสังเกต</label>
                        <textarea value={note} onChange={e => setNote(e.target.value)} className="w-full border p-3 rounded-lg h-24" placeholder="เช่น ตึกสีส้ม ตรงข้ามเสาไฟฟ้า..." />
                    </div>
                    
                    {/* Incomplete Flag */}
                    <label className="flex items-center gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg cursor-pointer">
                        <input 
                            type="checkbox" 
                            checked={isIncomplete} 
                            onChange={e => setIsIncomplete(e.target.checked)}
                            className="w-5 h-5 text-yellow-600 rounded focus:ring-yellow-500 border-gray-300"
                        />
                        <div className="text-sm">
                            <span className="font-bold text-gray-800 block">ข้อมูลยังไม่ครบถ้วน</span>
                            <span className="text-gray-500 text-xs">บันทึกไว้ก่อน แล้วกลับมาแก้ไขเพิ่มเติมภายหลัง</span>
                        </div>
                    </label>
                </div>

                {/* Images */}
                <div>
                     <label className="block text-sm font-medium text-gray-700 mb-2">รูปภาพประกอบ (สูงสุด 5 รูป)</label>
                     <div className="grid grid-cols-3 gap-2">
                         {images.map((img, i) => (
                             <div key={i} className="relative aspect-square">
                                 <img src={img} className="w-full h-full object-cover rounded-lg border" />
                                 <button 
                                    type="button"
                                    onClick={() => setImages(images.filter((_, idx) => idx !== i))}
                                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-1 shadow"
                                >
                                    <X size={12} />
                                </button>
                             </div>
                         ))}
                         {images.length < 5 && (
                             <label className="aspect-square bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 text-gray-400">
                                 <Camera size={24} />
                                 <span className="text-xs mt-1">เพิ่มรูป</span>
                                 <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                             </label>
                         )}
                     </div>
                </div>

                {/* Info Text */}
                <div className="text-xs text-gray-400 text-center">
                    {currentUser?.role === UserRole.ADMIN 
                        ? 'คุณเป็นแอดมิน ข้อมูลจะถูกบันทึกทันที' 
                        : 'ข้อมูลจะแสดงผลทันทีพร้อมสถานะ "รอตรวจสอบ"'}
                </div>
            </div>
        </div>
    );
};

const AuthForm: React.FC<{ isRegister: boolean, onBack: () => void, onSuccess: (user: User) => void }> = ({ isRegister, onBack, onSuccess }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPass, setConfirmPass] = useState('');
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        const users = StorageService.getUsers();

        if (isRegister) {
            if (password !== confirmPass) {
                setError('รหัสผ่านไม่ตรงกัน');
                return;
            }
            if (users.find(u => u.username === username)) {
                setError('ชื่อผู้ใช้นี้มีอยู่แล้ว');
                return;
            }

            const newUser: User = {
                username,
                password, // Mock store
                role: UserRole.MEMBER,
                securityQuestion: question,
                securityAnswer: answer
            };
            StorageService.saveUser(newUser);
            onSuccess(newUser);
        } else {
            // Login
            const user = users.find(u => u.username === username && u.password === password);
            if (user) {
                onSuccess(user);
            } else {
                setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
            }
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
             <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-lg">
                <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">{isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</h2>
                
                {error && <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อผู้ใช้</label>
                        <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full border p-2 rounded-lg" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน</label>
                        <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full border p-2 rounded-lg" required />
                    </div>
                    
                    {isRegister && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ยืนยันรหัสผ่าน</label>
                                <input type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} className="w-full border p-2 rounded-lg" required />
                            </div>
                            <div className="border-t pt-4 mt-2">
                                <p className="text-xs text-gray-500 mb-2">คำถามความปลอดภัย (กรณีลืมรหัส)</p>
                                <input type="text" placeholder="คำถาม" value={question} onChange={e => setQuestion(e.target.value)} className="w-full border p-2 rounded-lg mb-2 text-sm" required />
                                <input type="text" placeholder="คำตอบ" value={answer} onChange={e => setAnswer(e.target.value)} className="w-full border p-2 rounded-lg text-sm" required />
                            </div>
                        </>
                    )}

                    <button type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg mt-4">
                        {isRegister ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}
                    </button>
                </form>

                <div className="mt-6 text-center text-sm">
                    {isRegister ? (
                         <p>มีบัญชีแล้ว? <span onClick={onBack} className="text-blue-600 font-bold cursor-pointer">เข้าสู่ระบบ</span></p>
                    ) : (
                         <p>ยังไม่มีบัญชี? <span onClick={() => window.location.reload()} className="text-blue-600 font-bold cursor-pointer">สมัครสมาชิก</span> (ใช้ปุ่ม Back เพื่อกลับไปเลือกสมัครสมาชิก)</p>
                    )}
                    <button onClick={onBack} className="mt-4 text-gray-400 text-xs underline">กลับหน้าหลัก</button>
                </div>
             </div>
        </div>
    );
};

export default App;
