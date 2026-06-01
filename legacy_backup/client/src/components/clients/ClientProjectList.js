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
        // If server returned { projects } or an array
        const arr = Array.isArray(res) ? res : (res.projects || res.project || []);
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
            {projects.map(p => (
              <div className="project-item" key={p._id || p.id}>
                <h3>{p.title}</h3>
                <p className="muted">{p.status ? `${p.status} • ` : ''}{p.proposals ? `${p.proposals.length} Proposals` : '0 Proposals'}</p>
                <Link to={`/client/projects/${p._id || p.id}`}>View Details</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectList;
