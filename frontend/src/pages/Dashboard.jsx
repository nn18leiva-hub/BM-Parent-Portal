import React, { useEffect, useState, useRef } from 'react';
import { apiFetch } from '../services/api';
import { Link } from 'react-router-dom';
import { FilePlus, Eye, Clock, CheckCircle, AlertTriangle, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const { user, fetchProfile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [ssnModalOpen, setSsnModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  
  const isVerified = user && (user.verified || user.ssn_verified);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const data = await apiFetch('/requests/my-requests');
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to load your requests. ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'pending_verification':
        return <span className="status-badge pending_verification"><Clock size={12} className="mr-1" style={{ marginRight: '4px' }}/> Pending ID</span>;
      case 'pending':
        return <span className="status-badge pending"><Clock size={12} className="mr-1" style={{ marginRight: '4px' }}/> Pending</span>;
      case 'ready_for_pickup':
        return <span className="status-badge ready_for_pickup"><CheckCircle size={12} className="mr-1" style={{ marginRight: '4px' }}/> Ready</span>;
      default:
        return <span className="status-badge" style={{ backgroundColor: 'rgba(255,255,255,0.1)', border: '1px solid var(--glass-border)' }}>{status}</span>;
    }
  };

  const handleSsnUpload = async (e) => {
    e.preventDefault();
    if (!fileInputRef.current.files[0]) return;
    setUploadLoading(true);
    setUploadError('');
    const form = new FormData();
    // Assuming backend takes 'ssn_card' or 'image' or similar. We'll send standard default.
    form.append('ssn_card', fileInputRef.current.files[0]);
    try {
      await apiFetch('/parent/upload-ssn-card', {
        method: 'POST',
        body: form
      });
      await fetchProfile(); // Reload user state
      setSsnModalOpen(false);
    } catch (err) {
      setUploadError(err.message || 'Failed to upload SSN');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleReceiptUpload = async (e) => {
    e.preventDefault();
    if (!fileInputRef.current?.files[0]) return;
    setUploadLoading(true);
    setUploadError('');
    const form = new FormData();
    form.append('receipt_image', fileInputRef.current.files[0]);
    form.append('request_id', selectedRequestId);
    try {
      await apiFetch('/payment/upload-receipt', {
        method: 'POST',
        body: form
      });
      setReceiptModalOpen(false);
      loadRequests();
    } catch (err) {
      setUploadError(err.message || 'Failed to upload Receipt');
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <div>
      {!isVerified && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="flex items-center gap-3">
            <AlertTriangle color="#ef4444" />
            <div>
              <h4 style={{ margin: 0, color: '#f87171' }}>Action Required: Id/SSN Verification</h4>
              <p style={{ margin: 0, fontSize: '0.875rem' }}>Your requests will not be processed until your identity is verified.</p>
            </div>
          </div>
          <button className="btn-primary" onClick={() => setSsnModalOpen(true)} style={{ width: 'auto', padding: '0.5rem 1rem' }}>
            Upload SSN
          </button>
        </div>
      )}

      {ssnModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ maxWidth: '500px', width: '100%', position: 'relative' }}>
            <h3 className="mb-2">Upload SSN / ID Card</h3>
            <p className="mb-4" style={{ color: 'var(--text-muted)' }}>We securely verify your identity before processing documents.</p>
            {uploadError && <div className="error-text mb-3 p-2">{uploadError}</div>}
            <form onSubmit={handleSsnUpload}>
              <div className="form-group">
                <input type="file" ref={fileInputRef} accept="image/*" className="form-input" required />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setSsnModalOpen(false)} className="btn-secondary" style={{ width: 'auto' }}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ width: 'auto' }} disabled={uploadLoading}>
                  {uploadLoading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receiptModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ maxWidth: '500px', width: '100%', position: 'relative' }}>
            <h3 className="mb-2">Upload Bank Receipt</h3>
            <p className="mb-4" style={{ color: 'var(--text-muted)' }}>Upload the transfer receipt image to initiate request processing.</p>
            {uploadError && <div className="error-text mb-3 p-2">{uploadError}</div>}
            <form onSubmit={handleReceiptUpload}>
              <div className="form-group">
                <input type="file" ref={fileInputRef} accept="image/*" className="form-input" required />
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setReceiptModalOpen(false)} className="btn-secondary" style={{ width: 'auto' }}>Cancel</button>
                <button type="submit" className="btn-primary" style={{ width: 'auto' }} disabled={uploadLoading}>
                  {uploadLoading ? 'Uploading...' : 'Upload Receipt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <div>
          <h2>My Requests</h2>
          <p style={{ color: 'var(--text-muted)' }}>Manage your submitted document requests.</p>
        </div>
        <Link to="/dashboard/new" className="btn-primary" style={{ width: 'auto' }}>
          <FilePlus size={18} />
          New Request
        </Link>
      </div>

      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        {loading ? (
          <div className="p-4 text-center">Loading requests...</div>
        ) : error ? (
          <div className="p-4 text-center error-text">{error}</div>
        ) : requests.length === 0 ? (
          <div className="text-center p-4" style={{ padding: '3rem 2rem' }}>
             <FilePlus size={48} color="var(--glass-border)" style={{ marginBottom: '1rem' }} />
             <h3>No requests yet</h3>
             <p style={{ color: 'var(--text-muted)' }}>You haven't requested any documents.</p>
             <Link to="/dashboard/new" className="btn-primary mt-2" style={{ width: 'auto' }}>Request Now</Link>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Document</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Delivery</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map(req => (
                  <tr key={req.request_id}>
                    <td style={{ fontWeight: 500 }}>#{req.request_id}</td>
                    <td>{req.document_type_name || `Doc ID: ${req.document_type_id}`}</td>
                    <td>{req.student_full_name}</td>
                    <td>{getStatusBadge(req.status)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{req.delivery_method}</td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {new Date(req.request_date).toLocaleDateString()}
                    </td>
                    <td>
                      {/* If status is pending but it requires payment, maybe they need to upload it.
                          We don't know easily without document_types, but assuming user uploads receipt if pending. */}
                      <button 
                        className="btn-secondary" 
                        style={{ padding: '4px 8px', fontSize: '0.75rem', width: 'auto' }}
                        onClick={() => { setSelectedRequestId(req.request_id); setReceiptModalOpen(true); }}
                      >
                         <Upload size={14} className="inline mr-1"/> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
