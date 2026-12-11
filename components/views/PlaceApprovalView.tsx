import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  AlertTriangle, 
  Clock, 
  ShieldCheck, 
  Sparkles, 
  Search, 
  Filter, 
  Compass, 
  Eye, 
  Check, 
  X, 
  ChevronRight,
  Sun,
  Moon,
  Users,
  ExternalLink,
  MessageSquare
} from 'lucide-react';
import { mockPlaceProposals } from '../../data/mockData';
import { PublicPlaceProposal } from '../../types/admin';

interface PlaceApprovalViewProps {
  selectedCity: string;
}

export const PlaceApprovalView: React.FC<PlaceApprovalViewProps> = ({ selectedCity }) => {
  const [proposals, setProposals] = useState<PublicPlaceProposal[]>(mockPlaceProposals);
  const [selectedItem, setSelectedItem] = useState<PublicPlaceProposal | null>(mockPlaceProposals[0]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'need_info'>('all');
  const [search, setSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modal reason for reject / request info
  const [modalType, setModalType] = useState<'reject' | 'need_info' | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const filteredProposals = proposals.filter((item) => {
    const matchCity = selectedCity === 'all' || item.city === selectedCity;
    const matchStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
                        item.district.toLowerCase().includes(search.toLowerCase()) ||
                        item.proposerName.toLowerCase().includes(search.toLowerCase());
    return matchCity && matchStatus && matchSearch;
  });

  const handleApprove = (id: string) => {
    setProposals((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            status: 'approved',
            adminNotes: 'Đã phê duyệt và kích hoạt lên bản đồ săn IRL toàn quốc.',
          };
        }
        return p;
      })
    );
    if (selectedItem?.id === id) {
      setSelectedItem((prev) => prev ? { ...prev, status: 'approved' } : null);
    }
    showToast(`✓ Đã duyệt địa điểm "${selectedItem?.name}" và cấp 150 XP cho người đề xuất!`);
  };

  const handleSubmitActionWithNote = () => {
    if (!selectedItem || !modalType) return;

    const newStatus = modalType === 'reject' ? 'rejected' : 'need_info';
    setProposals((prev) =>
      prev.map((p) => {
        if (p.id === selectedItem.id) {
          return {
            ...p,
            status: newStatus,
            adminNotes: noteInput || (modalType === 'reject' ? 'Từ chối do không đảm bảo an toàn' : 'Yêu cầu gửi thêm ảnh thực tế'),
          };
        }
        return p;
      })
    );

    setSelectedItem((prev) => prev ? {
      ...prev,
      status: newStatus,
      adminNotes: noteInput || (modalType === 'reject' ? 'Từ chối do không đảm bảo an toàn' : 'Yêu cầu gửi thêm ảnh thực tế'),
    } : null);

    showToast(modalType === 'reject' ? 'Đã từ chối địa điểm này.' : 'Đã gửi yêu cầu bổ sung thông tin đến người dùng.');
    setModalType(null);
    setNoteInput('');
  };

  const pendingCount = proposals.filter((p) => p.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-3 text-xs border border-slate-700 animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            Hội Đồng Kiểm Duyệt Địa Điểm Công Cộng (Public Venue Moderation)
          </h1>
          <p className="text-xs text-slate-500">
            Thẩm định địa điểm do cộng đồng đề xuất: Kiểm tra rủi ro an ninh, ánh sáng ban đêm, tọa độ Geofence trước khi kích hoạt lên bản đồ IRL
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
            {pendingCount} Địa điểm đang chờ duyệt
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Lọc theo tên điểm, quận, hoặc người gửi..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'pending', label: `Chờ duyệt (${pendingCount})` },
            { id: 'approved', label: 'Đã duyệt' },
            { id: 'need_info', label: 'Cần bổ sung' },
            { id: 'rejected', label: 'Đã từ chối' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                statusFilter === st.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/60'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Layout: Left Queue, Right Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Proposal Cards Queue */}
        <div className="lg:col-span-5 space-y-3">
          {filteredProposals.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
              Không có địa điểm nào trong mục lọc này
            </div>
          ) : (
            filteredProposals.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-white border-indigo-600 ring-2 ring-indigo-500/10 shadow-sm'
                      : 'bg-white border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      {item.code}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : item.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : item.status === 'need_info'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200 animate-pulse'
                      }`}
                    >
                      {item.status === 'approved'
                        ? 'Đã Duyệt'
                        : item.status === 'rejected'
                        ? 'Từ Chối'
                        : item.status === 'need_info'
                        ? 'Cần Thêm Thông Tin'
                        : 'Chờ Kiểm Duyệt'}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-xs mb-1 line-clamp-1">
                    {item.name}
                  </h3>

                  <p className="text-slate-500 text-[11px] flex items-center gap-1 mb-2">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{item.district}, {item.city}</span>
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <img
                        src={item.proposerAvatar}
                        alt={item.proposerName}
                        className="w-5 h-5 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <span className="font-medium text-slate-700">{item.proposerName}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{item.submittedAt}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Detailed Inspection & Approval Dossier */}
        <div className="lg:col-span-7">
          {selectedItem ? (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-6 sticky top-24">
              {/* Dossier Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      {selectedItem.code}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200/60">
                      {selectedItem.category}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    {selectedItem.name}
                  </h2>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>{selectedItem.address}, {selectedItem.district}, {selectedItem.city}</span>
                  </p>
                </div>

                <div className="text-right text-xs shrink-0">
                  <span className="text-slate-400 block">Thời gian đề xuất</span>
                  <span className="font-semibold text-slate-700">{selectedItem.submittedAt}</span>
                </div>
              </div>

              {/* Photo Evidence & Location Images */}
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Hình ảnh thực tế địa điểm do người dùng gửi
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {selectedItem.images.map((imgUrl, i) => (
                    <div key={i} className="relative h-40 rounded-xl overflow-hidden border border-slate-200 group">
                      <img
                        src={imgUrl}
                        alt="Location photo"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded font-medium">
                        Ảnh xác minh #{i + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Safety & Environment Feasibility Checklist */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-3">
                <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Bảng Thẩm Định An Toàn & Trật Tự Công Cộng
                </p>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200/60">
                    <span className={`w-2 h-2 rounded-full ${!selectedItem.safetyCheck.isRestrictedZone ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                    <span className="text-slate-600">Vùng cấm quân sự/công sở:</span>
                    <span className="font-bold text-slate-800 ml-auto">
                      {!selectedItem.safetyCheck.isRestrictedZone ? 'Không vi phạm' : 'Khu vực nhạy cảm'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200/60">
                    <span className={`w-2 h-2 rounded-full ${selectedItem.safetyCheck.hasNightLighting ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                    <span className="text-slate-600">Đèn chiếu sáng ban đêm:</span>
                    <span className="font-bold text-slate-800 ml-auto">
                      {selectedItem.safetyCheck.hasNightLighting ? 'Đầy đủ ánh sáng' : 'Tối / Hạn chế'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200/60">
                    <span className={`w-2 h-2 rounded-full ${selectedItem.safetyCheck.trafficSafety === 'An toàn' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                    <span className="text-slate-600">An toàn giao thông:</span>
                    <span className="font-bold text-slate-800 ml-auto">
                      {selectedItem.safetyCheck.trafficSafety}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-200/60">
                    <span className={`w-2 h-2 rounded-full ${selectedItem.safetyCheck.crowdPermitted ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                    <span className="text-slate-600">Cho phép tụ tập nhóm:</span>
                    <span className="font-bold text-slate-800 ml-auto">
                      {selectedItem.safetyCheck.crowdPermitted ? 'Cho phép' : 'Hạn chế tụ tập'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Coordinates & Proposed Geofence */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <span className="text-slate-500 text-[11px] block">Tọa độ GPS đề xuất:</span>
                  <span className="font-mono font-bold text-indigo-700 text-xs">
                    {selectedItem.latitude.toFixed(4)}, {selectedItem.longitude.toFixed(4)}
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Khớp với bản đồ thực địa</span>
                </div>

                <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                  <span className="text-slate-500 text-[11px] block">Bán kính Geofence hợp lệ:</span>
                  <span className="font-bold text-indigo-700 text-xs">
                    R = {selectedItem.radiusMeters} mét
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">Khoảng cách check-in an toàn</span>
                </div>
              </div>

              {/* Description & Check-in Clue */}
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-bold text-slate-700 mb-1">Mô tả đặc điểm địa điểm:</p>
                  <p className="text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed">
                    {selectedItem.description}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-700 mb-1">Gợi ý / Cơ chế Check-in (Clue):</p>
                  <p className="text-indigo-900 bg-indigo-50/60 p-3 rounded-lg border border-indigo-200/60 leading-relaxed font-medium">
                    💡 {selectedItem.checkinClue}
                  </p>
                </div>

                <div>
                  <p className="font-bold text-slate-700 mb-1.5">Hoạt động IRL đề xuất:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedItem.proposedActivities.map((act, idx) => (
                      <span key={idx} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md font-medium text-[11px]">
                        ✦ {act}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Proposer Info */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedItem.proposerAvatar}
                    alt={selectedItem.proposerName}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white"
                  />
                  <div>
                    <p className="font-bold text-slate-900">{selectedItem.proposerName}</p>
                    <p className="text-[11px] text-slate-500">Người đề xuất địa điểm</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Điểm uy tín:</span>
                  <span className="font-bold text-emerald-600">★ {selectedItem.proposerReputation} / 5.0</span>
                </div>
              </div>

              {/* Admin Notes if any */}
              {selectedItem.adminNotes && (
                <div className="p-3 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 text-xs">
                  <span className="font-bold">Ghi chú của Hội đồng duyệt: </span>
                  {selectedItem.adminNotes}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
                <button
                  onClick={() => {
                    setModalType('reject');
                    setNoteInput('');
                  }}
                  className="px-4 py-2 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <X className="w-4 h-4" />
                  <span>Từ Chối</span>
                </button>

                <button
                  onClick={() => {
                    setModalType('need_info');
                    setNoteInput('');
                  }}
                  className="px-4 py-2 border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Yêu Cầu Bổ Sung</span>
                </button>

                <button
                  onClick={() => handleApprove(selectedItem.id)}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
                >
                  <Check className="w-4 h-4" />
                  <span>Phê Duyệt & Lên Bản Đồ IRL</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs">
              Chọn một địa điểm bên danh sách để xem hồ sơ thẩm định
            </div>
          )}
        </div>
      </div>

      {/* Modal ghi chú lý do từ chối hoặc yêu cầu bổ sung */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">
                {modalType === 'reject' ? 'Lý do từ chối địa điểm' : 'Yêu cầu người dùng bổ sung thông tin'}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="text-slate-400 hover:text-slate-600 text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-600 mb-2">
                Thông báo này sẽ được gửi trực tiếp đến người đề xuất (
                <span className="font-semibold text-slate-800">{selectedItem?.proposerName}</span>):
              </p>
              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={
                  modalType === 'reject'
                    ? 'Ví dụ: Địa điểm không an toàn vào ban đêm, lối đi hẹp hoặc có biển cấm tụ tập...'
                    : 'Ví dụ: Cần gửi thêm ảnh chụp góc rộng của vị trí check-in và bảng tên địa danh...'
                }
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalType(null)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSubmitActionWithNote}
                className={`px-4 py-1.5 text-xs font-semibold text-white rounded-lg shadow-xs transition-colors ${
                  modalType === 'reject' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                Xác Nhận & Gửi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
