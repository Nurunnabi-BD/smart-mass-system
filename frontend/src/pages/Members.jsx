import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import {
  Search,
  UserPlus,
  Edit2,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Eye,
  Calendar,
  CheckCircle,
  XCircle,
  Key
} from 'lucide-react';

const Members = () => {
  const { user: currentUser, addNotification } = useAuth();
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  // Selected items state
  const [selectedMember, setSelectedMember] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    joiningDate: '',
    status: 'active',
    createUserAccount: false,
    userRole: 'member',
    userPassword: '',
  });

  const isEditable = currentUser?.role === 'admin' || currentUser?.role === 'manager';
  const isDeletable = currentUser?.role === 'admin';

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/members?search=${search}&status=${statusFilter}`);
      if (res.data.success) {
        setMembers(res.data.data);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch members list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [search, statusFilter]);

  const handleOpenAdd = () => {
    setSelectedMember(null);
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      address: '',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'active',
      createUserAccount: false,
      userRole: 'member',
      userPassword: '',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (member) => {
    setSelectedMember(member);
    setFormData({
      fullName: member.fullName,
      phone: member.phone,
      email: member.email || '',
      address: member.address || '',
      joiningDate: member.joiningDate ? new Date(member.joiningDate).toISOString().split('T')[0] : '',
      status: member.status,
      createUserAccount: false,
      userRole: member.user?.role || 'member',
      userPassword: '',
    });
    setIsAddEditOpen(true);
  };

  const handleOpenView = (member) => {
    setSelectedMember(member);
    setIsViewOpen(true);
  };

  const handleOpenDelete = (member) => {
    setSelectedMember(member);
    setIsDeleteOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (selectedMember) {
        // Edit Member
        const res = await axios.put(`/api/members/${selectedMember._id}`, {
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email || undefined,
          address: formData.address,
          joiningDate: formData.joiningDate,
          status: formData.status,
          userRole: currentUser?.role === 'admin' ? formData.userRole : undefined,
        });

        if (res.data.success) {
          addNotification('Member', `Updated member: ${formData.fullName}`);
          fetchMembers();
          setIsAddEditOpen(false);
        }
      } else {
        // Add Member
        const res = await axios.post('/api/members', {
          fullName: formData.fullName,
          phone: formData.phone,
          email: formData.email || undefined,
          address: formData.address,
          joiningDate: formData.joiningDate,
          status: formData.status,
        });

        if (res.data.success) {
          const createdMember = res.data.data;
          
          // Optionally provision User credentials if checkbox ticked
          if (formData.createUserAccount && formData.email && formData.userPassword) {
            await axios.post('/api/auth/register', {
              name: formData.fullName,
              email: formData.email,
              password: formData.userPassword,
              role: formData.userRole,
              memberId: createdMember._id,
            });
            addNotification('Auth', `Provisioned system account for ${formData.fullName}`);
          }

          addNotification('Member', `Added new member: ${formData.fullName}`);
          fetchMembers();
          setIsAddEditOpen(false);
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Error occurred while saving');
    }
  };

  const handleDelete = async () => {
    if (!selectedMember) return;
    try {
      const res = await axios.delete(`/api/members/${selectedMember._id}`);
      if (res.data.success) {
        addNotification('Member', `Deleted member: ${selectedMember.fullName}`);
        fetchMembers();
        setIsDeleteOpen(false);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete member');
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-white">Member Registry</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">View and manage mass boarders information</p>
        </div>

        {isEditable && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-indigo-500 active:scale-95 transition-all w-fit"
          >
            <UserPlus className="h-4.5 w-4.5" />
            <span>Add Member</span>
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-4.5 w-4.5" />
          </span>
          <input
            type="text"
            placeholder="Search by name, phone, email, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-transparent py-2 pl-9 pr-4 text-sm text-slate-850 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Status Dropdown */}
        <div className="w-full sm:w-48">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:text-slate-350"
          >
            <option value="all" className="dark:bg-slate-900">All Statuses</option>
            <option value="active" className="dark:bg-slate-900">Active Only</option>
            <option value="inactive" className="dark:bg-slate-900">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Members Grid/Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
            </div>
          ) : members.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-450">No members match your criteria</div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-450 font-semibold uppercase tracking-wider bg-slate-50/50 dark:bg-slate-900/30">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Contact Info</th>
                  <th className="py-3 px-4">Room / Address</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Login Linked</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                {members.map((member) => (
                  <tr key={member._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/30 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                          {member.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">{member.fullName}</p>
                          <p className="text-[10px] text-slate-400">Joined: {new Date(member.joiningDate).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-slate-650 dark:text-slate-350">
                        <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{member.phone}</span>
                      </div>
                      {member.email && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[150px]">{member.email}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[180px]">{member.address || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          member.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-450'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {member.user ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-500 dark:text-indigo-400">
                          <CheckCircle className="h-3.5 w-3.5" />
                          {member.user.role}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                          <XCircle className="h-3.5 w-3.5" />
                          No Account
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenView(member)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-200"
                          title="View Details"
                        >
                          <Eye className="h-4.5 w-4.5" />
                        </button>
                        {isEditable && (
                          <button
                            onClick={() => handleOpenEdit(member)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-slate-200"
                            title="Edit"
                          >
                            <Edit2 className="h-4.5 w-4.5" />
                          </button>
                        )}
                        {isDeletable && (
                          <button
                            onClick={() => handleOpenDelete(member)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/20 dark:hover:text-rose-455"
                            title="Delete"
                          >
                            <Trash2 className="h-4.5 w-4.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        title={selectedMember ? 'Edit Member Information' : 'Add New Member'}
      >
        <form onSubmit={handleSave} className="space-y-4 text-slate-700 dark:text-slate-300">
          {error && (
            <div className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500 border border-rose-500/20">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold block mb-1">Full Name *</label>
              <input
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                placeholder="e.g. Shakib Al Hasan"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Phone Number *</label>
              <input
                type="text"
                name="phone"
                required
                value={formData.phone}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                placeholder="e.g. 01700000000"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold block mb-1">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                placeholder="e.g. shajib@example.com"
              />
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1">Joining Date</label>
              <input
                type="date"
                name="joiningDate"
                value={formData.joiningDate}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Room / Address</label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              placeholder="e.g. Room 303, Hall A"
            />
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Registry Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleFormChange}
              className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
            >
              <option value="active" className="dark:bg-slate-900">Active</option>
              <option value="inactive" className="dark:bg-slate-900">Inactive</option>
            </select>
          </div>

          {/* Provision login user account details for additions */}
          {!selectedMember && (
            <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-850/50 space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="createUserAccount"
                  name="createUserAccount"
                  checked={formData.createUserAccount}
                  onChange={handleFormChange}
                  className="rounded border-slate-300 text-indigo-650 focus:ring-indigo-500 h-4 w-4"
                />
                <label htmlFor="createUserAccount" className="text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <Key className="h-3.5 w-3.5 text-indigo-500" />
                  Provision System Login Account
                </label>
              </div>

              {formData.createUserAccount && (
                <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <label className="text-[10px] font-bold uppercase block mb-1">Assign Access Role</label>
                    <select
                      name="userRole"
                      value={formData.userRole}
                      onChange={handleFormChange}
                      className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                    >
                      <option value="member" className="dark:bg-slate-900 font-sans">Member (View Only)</option>
                      <option value="manager" className="dark:bg-slate-900 font-sans">Manager (Record Entry)</option>
                      <option value="admin" className="dark:bg-slate-900 font-sans">Admin (Full Access)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase block mb-1">Temporary Password *</label>
                    <input
                      type="password"
                      name="userPassword"
                      required={formData.createUserAccount}
                      value={formData.userPassword}
                      onChange={handleFormChange}
                      className="w-full rounded-lg border border-slate-200 bg-transparent py-1.5 px-3 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-800"
                      placeholder="Min 6 characters"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Admin editing user account role */}
          {selectedMember && selectedMember.user && currentUser?.role === 'admin' && (
            <div className="rounded-lg bg-slate-50 p-4 dark:bg-slate-850/55 space-y-2">
              <label className="text-xs font-bold block mb-1">Modify System Access Role</label>
              <select
                name="userRole"
                value={formData.userRole}
                onChange={handleFormChange}
                className="w-full rounded-lg border border-slate-200 bg-transparent py-2 px-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-800"
              >
                <option value="member" className="dark:bg-slate-900">Member (View Only)</option>
                <option value="manager" className="dark:bg-slate-900">Manager (Record Entry)</option>
                <option value="admin" className="dark:bg-slate-900">Admin (Full Access)</option>
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddEditOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:scale-95"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Details View Modal */}
      <Modal
        isOpen={isViewOpen}
        onClose={() => setIsViewOpen(false)}
        title="Member Details Profile"
      >
        {selectedMember && (
          <div className="space-y-4 text-slate-700 dark:text-slate-350 text-sm">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500 text-2xl font-bold text-white shadow-md shadow-indigo-500/20">
                {selectedMember.fullName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-850 dark:text-slate-100">{selectedMember.fullName}</h3>
                <span
                  className={`inline-block rounded-full mt-1.5 px-2.5 py-0.5 text-xs font-semibold ${
                    selectedMember.status === 'active'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {selectedMember.status}
                </span>
              </div>
            </div>

            <div className="space-y-3 py-2">
              <div className="flex items-center gap-3">
                <Phone className="h-4.5 w-4.5 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Phone Number</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedMember.phone}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="h-4.5 w-4.5 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Email Address</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedMember.email || 'N/A'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="h-4.5 w-4.5 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Living Room / Address</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedMember.address || 'N/A'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="h-4.5 w-4.5 text-slate-400" />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Joining Date</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    {new Date(selectedMember.joiningDate).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>

            {selectedMember.user && (
              <div className="rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-4 dark:border-indigo-500/20 dark:bg-indigo-950/20">
                <h4 className="text-xs font-bold text-indigo-650 dark:text-indigo-400 flex items-center gap-1.5">
                  <Key className="h-4 w-4" />
                  Linked Login Account
                </h4>
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-450">Login Email</span>
                    <p className="font-semibold">{selectedMember.user.email}</p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-450">Access Role</span>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400 capitalize">{selectedMember.user.role}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setIsViewOpen(false)}
                className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-350 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                Close Profile
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Confirm Deletion"
      >
        {selectedMember && (
          <div className="space-y-4 text-slate-700 dark:text-slate-300">
            <p className="text-sm">
              Are you sure you want to delete member <strong className="text-slate-850 dark:text-white">{selectedMember.fullName}</strong>?
            </p>
            <div className="rounded-lg bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-400 border border-rose-500/20 leading-relaxed">
              <strong>Warning:</strong> This operation is permanent! It will delete the member profile, their linked login credentials, and all transaction histories (meals, expenses, deposits).
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 active:scale-95"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Members;
