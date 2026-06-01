// client/src/components/projects/PostProjectForm.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projects } from '../../utils/api';

const PostProjectForm = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [skills, setSkills] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const newProject = {
        title,
        description,
        budget: parseFloat(budget),
        skillsRequired: skills.split(',').map(s => s.trim()).filter(Boolean)
      };

      await projects.create(newProject);
      navigate('/client-dashboard');
    } catch (err) {
      console.error('Error posting project:', err);
      setError(err.message || 'Failed to post project. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: '40px auto', padding: 20 }}>
      <div style={{ background: 'white', padding: 28, borderRadius: 12, boxShadow: '0 8px 30px rgba(0,0,0,0.06)' }}>
        <h1 style={{ fontSize: 28, marginBottom: 12 }}>Post a New Project</h1>

        {error && (
          <div style={{ 
            background: '#fee', 
            color: '#c33', 
            padding: 12, 
            borderRadius: 8, 
            marginBottom: 16,
            border: '1px solid #fcc'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
          <label style={{ fontWeight: 600 }}>Project Title</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Build an e-commerce site"
            required
            style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }}
          />

          <label style={{ fontWeight: 600 }}>Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Brief description, goals and deliverables"
            rows={6}
            required
            style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd', resize: 'vertical' }}
          />

          <label style={{ fontWeight: 600 }}>Budget (in USD)</label>
          <input
            type="number"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            placeholder="e.g. 5000"
            required
            min="0"
            step="0.01"
            style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }}
          />

          <label style={{ fontWeight: 600 }}>Skills (comma-separated)</label>
          <input
            value={skills}
            onChange={e => setSkills(e.target.value)}
            placeholder="e.g. React, Node.js, MongoDB"
            style={{ padding: 10, borderRadius: 8, border: '1px solid #ddd' }}
          />

          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                background: loading ? '#94a3b8' : '#2563eb',
                color: 'white',
                padding: '10px 16px',
                borderRadius: 8,
                border: 'none',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Posting...' : 'Post Project'}
            </button>

            <button
              type="button"
              onClick={() => navigate('/client-dashboard')}
              disabled={loading}
              style={{
                background: '#e5e7eb',
                color: '#111827',
                padding: '10px 16px',
                borderRadius: 8,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostProjectForm;