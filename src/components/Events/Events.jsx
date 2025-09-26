import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Plus, Download, Navigation, Edit, Trash2, Upload, X, Image as ImageIcon } from 'lucide-react';
import api from '../../api';
import EventImageCell from './ImagePreview';
import Swal from 'sweetalert2';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


const Events = () => {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    event_name: '',
    description: '',
    location: '',
    start_date: '',
    end_date: '',
    pincode: '',
    latitude: '',
    longitude: '',
    address: '',
    photo: null
  });

  const [previewImage, setPreviewImage] = useState('');

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    filterEvents();
    setSelectedEvents([]);
  }, [events, searchTerm, statusFilter]);

  const fetchEvents = async () => {
    try {
      const response = await api.get('/events');
      if (response.data.status === 200) {
        setEvents(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      toast.error('Error fetching events: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const createEvent = async (eventData) => {
    try {
      const formDataToSend = new FormData();
      Object.keys(eventData).forEach(key => {
        if (key === 'photo' && eventData[key]) {
          formDataToSend.append('photo', eventData[key]);
        } else if (eventData[key] !== null && eventData[key] !== undefined) {
          formDataToSend.append(key, eventData[key]);
        }
      });

      const response = await api.post('/create', formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const updateEvent = async (id, eventData) => {
    try {
      const formDataToSend = new FormData();
      Object.keys(eventData).forEach(key => {
        if (key === 'photo' && eventData[key]) {
          formDataToSend.append('photo', eventData[key]);
        } else if (eventData[key] !== null && eventData[key] !== undefined) {
          formDataToSend.append(key, eventData[key]);
        }
      });

      formDataToSend.append('_method', 'PUT');
      const response = await api.post(`/events/${id}`, formDataToSend, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const deleteEvent = async (id) => {
    try {
      const response = await api.delete(`/events/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const exportEvents = async (type, selectedIds = null) => {
    try {
      let url = `/events/export/${type}`;
      if (selectedIds && selectedIds.length > 0) {
        url += `?event_ids=${selectedIds.join(',')}`;
      }

      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data]);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `events.${type}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error('Error exporting events:', error);
      toast.error('Error exporting events: ' + (error.response?.data?.message || error.message));
    }
  };

  const filterEvents = () => {
    let filtered = events;

    if (searchTerm) {
      filtered = filtered.filter(event =>
        event.event_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.location.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter) {
      filtered = filtered.filter(event => event.status === statusFilter);
    }

    setFilteredEvents(filtered);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        toast.error('Please select a valid image file (JPEG, PNG, GIF, WEBP)');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Image size should be less than 2MB');
        return;
      }

      setFormData(prev => ({ ...prev, photo: file }));

      const reader = new FileReader();
      reader.onload = (e) => setPreviewImage(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setFormData(prev => ({ ...prev, photo: null }));
    setPreviewImage('');
  };

const getCurrentLocation = () => {
  try {
    fetch('https://ipapi.co/json/')
      .then(response => response.json())
      .then(data => {
        const latitude = data.latitude;
        const longitude = data.longitude;
        const city = data.city;
        const region = data.region;
        const country = data.country_name;
        const pincode = data.postal; 
        const address = [city, region, country].filter(Boolean).join(', ');

        setFormData(prev => ({
          ...prev,
          location: address || `Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`,
          address: address,
          latitude,
          longitude,
          pincode: pincode || ''
        }));
      })
      .catch(error => {
        console.error('Error fetching location:', error);
        setFormData(prev => ({
          ...prev,
          location: 'Unable to fetch location',
        }));
      });
  } catch (error) {
    console.error('Unexpected error:', error);
    setFormData(prev => ({
      ...prev,
      location: 'Unable to fetch location',
    }));
  }
};


  const fetchLocationFromPincode = async (pincode) => {
    if (!pincode || pincode.length !== 6) {
      toast.error('Please enter a valid 6-digit pincode');
      return;
    }

    setPincodeLoading(true);
    try {
      const response = await api.get(`/pincode/${pincode}`);
      const data = response.data;

      if (data[0].Status === 'Success' && data[0].PostOffice && data[0].PostOffice.length > 0) {
        const postOffice = data[0].PostOffice[0];
        const address = [
          postOffice.Name,
          postOffice.Block,
          postOffice.District,
          postOffice.State,
          pincode
        ].filter(Boolean).join(', ');

        setFormData(prev => ({
          ...prev,
          location: address,
          address: address,
          pincode
        }));
      } else {
        toast.error('Invalid pincode or no data found');
      }
    } catch (error) {
      console.error('Error fetching location from pincode:', error);
      toast.error('Error fetching location from pincode. Please try again.');
    } finally {
      setPincodeLoading(false);
    }
  };

  const handlePincodeChange = (e) => {
    const pincode = e.target.value.replace(/\D/g, '');
    setFormData(prev => ({ ...prev, pincode }));
    if (pincode.length === 6) fetchLocationFromPincode(pincode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      if (editingEvent) {
        await updateEvent(editingEvent.id, formData);
        toast.success('Event updated successfully!');
      } else {
        await createEvent(formData);
        toast.success('Event created successfully!');
      }

      resetForm();
      fetchEvents();
    } catch (error) {
      console.error('Error saving event:', error);
      toast.error('Error saving event: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      event_name: event.event_name,
      description: event.description,
      location: event.location,
      start_date: format(new Date(event.start_date), "yyyy-MM-dd'T'HH:mm"),
      end_date: format(new Date(event.end_date), "yyyy-MM-dd'T'HH:mm"),
      pincode: event.pincode || '',
      latitude: event.latitude || '',
      longitude: event.longitude || '',
      address: event.location,
      photo: null
    });
    if (event.photo) setPreviewImage(`http://localhost:8000/storage/${event.photo}`);
    setShowForm(true);
  };

    const handleDelete = async (id) => {
    const result = await Swal.fire({
        title: 'Are you sure?',
        text: "You won't be able to revert this!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Yes, delete it!'
    });

    if (result.isConfirmed) {
        try {
        await deleteEvent(id);
        toast.success('Event deleted successfully!');
        fetchEvents();
        } catch (error) {
        console.error('Error deleting event:', error);
        toast.error('Error deleting event: ' + (error.response?.data?.message || error.message));
        }
    }
    };

  const resetForm = () => {
    setShowForm(false);
    setEditingEvent(null);
    setFormData({
      event_name: '',
      description: '',
      location: '',
      start_date: '',
      end_date: '',
      pincode: '',
      latitude: '',
      longitude: '',
      address: '',
      photo: null
    });
    setPreviewImage('');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <div>Loading events...</div>
      </div>
    );
  }

  return (
    <div>
    <ToastContainer />
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>Events Management</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={20} /> Add Event
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div style={{ background: 'var(--bg-secondary)', padding: '2rem', borderRadius: '10px', marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1.5rem' }}>{editingEvent ? 'Edit Event' : 'Create New Event'}</h3>
          <form onSubmit={handleSubmit}>
            {/* Image Upload Section */}
            <div className="form-group">
              <label className="form-label">Event Photo</label>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      border: '2px dashed var(--border)',
                      borderRadius: '10px',
                      padding: '2rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.3s',
                      background: previewImage ? 'transparent' : 'var(--bg-tertiary)'
                    }}
                    onClick={() => document.getElementById('photo-upload').click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = 'var(--accent)';
                      e.currentTarget.style.background = 'var(--bg-tertiary)';
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.background = previewImage ? 'transparent' : 'var(--bg-tertiary)';
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const files = e.dataTransfer.files;
                      if (files.length > 0) handleImageUpload({ target: { files: [files[0]] } });
                    }}
                  >
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                    {previewImage ? (
                      <div style={{ position: 'relative', display: 'inline-block' }}>
                        <img src={previewImage} alt="Preview" style={{ maxWidth: '200px', maxHeight: '200px', borderRadius: '5px' }} />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeImage(); }}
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
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <Upload size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-secondary)' }} />
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Click to upload or drag and drop</p>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>PNG, JPG, GIF, WEBP up to 2MB</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Input Fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Event Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.event_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, event_name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Location *</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="Enter location or use buttons below"
                    required
                  />
                  <button type="button" className="btn btn-secondary" onClick={getCurrentLocation} title="Use current location">
                    <Navigation size={16} />
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <div style={{ flex: 1, position: 'relative' }}>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.pincode}
                      onChange={handlePincodeChange}
                      placeholder="Enter 6-digit pincode"
                      maxLength="6"
                      style={{ paddingRight: '80px' }}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => fetchLocationFromPincode(formData.pincode)}
                      title="Fetch address from pincode"
                      disabled={!formData.pincode || formData.pincode.length !== 6 || pincodeLoading}
                      style={{
                        position: 'absolute',
                        right: '4px',
                        top: '4px',
                        padding: '0.25rem 0.5rem',
                        fontSize: '0.75rem'
                      }}
                    >
                      {pincodeLoading ? '...' : 'Fetch'}
                    </button>
                  </div>
                </div>
                {formData.address && (
                  <div style={{
                    marginTop: '0.5rem',
                    padding: '0.5rem',
                    background: 'var(--bg-tertiary)',
                    borderRadius: '5px',
                    fontSize: '0.875rem',
                    color: 'var(--text-secondary)'
                  }}>
                    <strong>Address:</strong> {formData.address}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Start Date *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formData.start_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">End Date *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formData.end_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
                  required
                />
              </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea
                className="form-input"
                rows="4"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={uploading}>
                {uploading ? 'Saving...' : 'Save Event'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Filters & Export */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Search events..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: '0.5rem',
            borderRadius: '5px',
            border: '1px solid var(--border)',
            flex: 1,
            marginRight: '1rem',
              background: '#2c2c2c', 
                color: '#e0e0e0',    
                placeholderColor: '#aaa'
          }}
        />

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary"
            onClick={() => exportEvents('excel', selectedEvents.length > 0 ? selectedEvents : null)}
          >
            <Download size={16} />
            {selectedEvents.length > 0 ? `Export Excel (${selectedEvents.length})` : 'Export All Excel'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => exportEvents('pdf', selectedEvents.length > 0 ? selectedEvents : null)}
          >
            <Download size={16} />
            {selectedEvents.length > 0 ? `Export PDF (${selectedEvents.length})` : 'Export All PDF'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => exportEvents('csv', selectedEvents.length > 0 ? selectedEvents : null)}
          >
            <Download size={16} />
            {selectedEvents.length > 0 ? `Export CVV (${selectedEvents.length})` : 'Export All CVV'}
          </button>
        </div>
      </div>

       <div className="table-container">
          <table>
            <thead>
              <tr>
                <th style={{ width: '50px' }}>
                  <input
                    type="checkbox"
                    className="checkbox"
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedEvents(filteredEvents.map(event => event.id));
                      } else {
                        setSelectedEvents([]);
                      }
                    }}
                  />
                </th>
                <th>Image</th>
                <th>Event Name</th>
                <th>Description</th>
                <th>Location</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.map((event) => (
                <tr key={event.id}>
                  <td>
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={selectedEvents.includes(event.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedEvents(prev => [...prev, event.id]);
                        } else {
                          setSelectedEvents(prev => prev.filter(id => id !== event.id));
                        }
                      }}
                    />
                  </td>
                    <EventImageCell event={event} />

                  <td>{event.event_name}</td>
                  <td>{event.description.substring(0, 50)}...</td>
                  <td>{event.location}</td>
                  <td>{format(new Date(event.start_date), 'MMM dd, yyyy HH:mm')}</td>
                  <td>{format(new Date(event.end_date), 'MMM dd, yyyy HH:mm')}</td>
                  <td>
                    <span className={`status-badge status-${event.status}`}>
                      {event.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.5rem' }}
                        onClick={() => handleEdit(event)}
                        title="Edit event"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        className="btn btn-error"
                        style={{ padding: '0.5rem', background: 'var(--error)' }}
                        onClick={() => handleDelete(event.id)}
                        title="Delete event"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {filteredEvents.length === 0 && (
            <div style={{ 
              textAlign: 'center', 
              padding: '2rem', 
              color: 'var(--text-secondary)' 
            }}>
              No events found
            </div>
          )}
        </div>
    </div>
  );
};

export default Events;
