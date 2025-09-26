import React, { useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';

const EventImageCell = ({ event }) => {
  const [preview, setPreview] = useState('');

  return (
    <>
      <td>
        {event.photo ? (
          <img
            src={`http://localhost:8000/storage/${event.photo}`}
            alt={event.event_name}
            style={{
              width: '50px',
              height: '50px',
              objectFit: 'cover',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
            onClick={() => setPreview(`http://localhost:8000/storage/${event.photo}`)}
          />
        ) : (
          <div
            style={{
              width: '50px',
              height: '50px',
              background: 'var(--bg-tertiary)',
              borderRadius: '5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)'
            }}
          >
            <ImageIcon size={20} />
          </div>
        )}
      </td>

      {/* Preview Modal */}
      {preview && (
        <div
          onClick={() => setPreview('')}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            cursor: 'pointer'
          }}
        >
          <div style={{ position: 'relative' }}>
            <img
              src={preview}
              alt="Preview"
              style={{ maxHeight: '80vh', maxWidth: '80vw', borderRadius: '10px' }}
            />
            <button
              onClick={(e) => { e.stopPropagation(); setPreview(''); }}
              style={{
                position: 'absolute',
                top: '-10px',
                right: '-10px',
                background: 'var(--error)',
                border: 'none',
                borderRadius: '50%',
                width: '30px',
                height: '30px',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default EventImageCell;
