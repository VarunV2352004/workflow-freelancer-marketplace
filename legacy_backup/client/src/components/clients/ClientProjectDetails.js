// client/src/components/clients/ClientProjectDetails.js
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { proposals as proposalsApi, projects as projectsApi } from '../../utils/api';
import '../../styles/Profile.css';
import '../../styles/ClientProjectDetails.css';

const ClientProjectDetails = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await projectsApi.get(projectId);
        if (!mounted) return;
        const proj = res || {};
        // If server returned { project } shape handled in api.get, so proj should be project object
        setProject(proj);
        // proposals may come from proj.proposals or separate field
        setProposals(proj.proposals || []);
      } catch (err) {
        console.error('Load project error', err);
        setError(err.message || 'Failed to load project or proposals');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [projectId]);

  const handleAction = async (proposalId, action) => {
    if (!window.confirm(`Are you sure you want to ${action} this proposal?`)) return;
    try {
      setActionLoading(proposalId);
      const res = await proposalsApi.updateStatus(proposalId, action);
      if (action === 'accept') {
        setProposals(prev => prev.map(p => p._id === proposalId ? { ...p, status: 'accepted' } : (p.status === 'pending' && p._id !== proposalId ? { ...p, status: 'rejected' } : p)));
        setProject(prev => prev ? { ...prev, status: 'in-progress', assignedFreelancer: res.project?.assignedFreelancer || res.proposal?.freelancerId } : prev);
      } else {
        setProposals(prev => prev.map(p => p._id === proposalId ? { ...p, status: 'rejected' } : p));
      }
    } catch (err) {
      console.error(err);
      alert(err.message || 'Action failed');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <div className="page-container"><div className="card">Loading project…</div></div>;

  return (
    <div className="page-container">
      <div className="card project-header">
        <div>
          <h1 className="project-title">Project Details (ID: {projectId})</h1>
          {project && (
            <div className="project-meta-row">
              <div className="meta-item"><strong>Title:</strong> {project.title || '—'}</div>
              <div className="meta-item"><strong>Status:</strong> {project.status || '—'}</div>
              <div className="meta-item"><strong>Budget:</strong> {project.budget ? `$${project.budget}` : '—'}</div>
            </div>
          )}
        </div>

        <div className="project-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-green" onClick={() => { setError(''); window.location.reload(); }}>Refresh</button>
        </div>

        {error && <div className="error-box">{error}</div>}
      </div>

      <div className="card proposals-section">
        <h2 className="section-title">Proposals</h2>
        {proposals.length === 0 ? (
          <div className="empty">No proposals yet.</div>
        ) : (
          <div className="proposals-grid">
            {proposals.map(p => (
              <div className="proposal-card" key={p._id || p.id}>
                <div className="proposal-top">
                  <div className="proposal-author">
                    <div className="author-name">{p.freelancerId?.username || p.freelancerName || 'Freelancer'}</div>
                    <div className="author-sub">{p.freelancerId?.email || ''}</div>
                  </div>
                  <div className={`proposal-status ${p.status}`}>{p.status || 'pending'}</div>
                </div>

                <div className="proposal-body">
                  <div className="proposal-rate"><strong>Bid:</strong> ${p.bidAmount || p.rate || '—'}</div>
                  <div className="proposal-text">{p.coverLetter || p.message || p.messageText || 'No message provided.'}</div>
                  {p.resumeFilePath && <a className="resume-link" href={`${process.env.REACT_APP_API_URL || ''}${p.resumeFilePath}`} target="_blank" rel="noreferrer">View Resume</a>}
                </div>

                <div className="proposal-actions">
                  {p.status === 'pending' && (
                    <>
                      <button className="btn btn-blue" onClick={() => handleAction(p._id, 'accept')} disabled={actionLoading === p._id}>Accept</button>
                      <button className="btn btn-outline" onClick={() => handleAction(p._id, 'reject')} disabled={actionLoading === p._id}>Reject</button>
                    </>
                  )}
                  {p.status === 'accepted' && <span className="accepted-note">Accepted</span>}
                  {p.status === 'rejected' && <span className="rejected-note">Rejected</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientProjectDetails;
