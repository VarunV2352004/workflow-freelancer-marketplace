// client/src/components/clients/ProjectList.js
import React, { useEffect, useState } from 'react';
import { projects as projectsApi } from '../../utils/api';
import { Link } from 'react-router-dom';
import '../../styles/ProjectList.css';

const ProjectList = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await projectsApi.list();
        if (!mounted) return;
        const arr = Array.isArray(res) ? res : (res.projects || res.project || []);
        arr.forEach(p => { if (!p._id && !p.id) console.warn('Project missing id:', p); });
        setProjects(arr);
      } catch (err) {
        console.error('Project list load:', err);
        setError(err.message || 'Failed to load projects');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  if (loading) return <div className="page-container"><div className="card">Loading projects…</div></div>;

  return (
    <div className="page-container">
      <div className="card">
        <h1>My Projects</h1>
        {error && <div className="error-box">{error}</div>}
        {projects.length === 0 ? (
          <div className="empty">No projects found.</div>
        ) : (
          <div className="project-list">
            {projects.map(p => {
              const pid = p._id || p.id;
              return (
                <div className="project-item" key={pid || Math.random()}>
                  <h3>{p.title}</h3>
                  <p className="muted">{p.status ? `${p.status} • ` : ''}{Array.isArray(p.proposals) ? `${p.proposals.length} Proposals` : (p.proposals ? `${p.proposals} Proposals` : '0 Proposals')}</p>
                  {pid ? <Link to={`/client/projects/${pid}`}>View Details</Link> : <span style={{color:'#d00'}}>Missing id</span>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectList;
