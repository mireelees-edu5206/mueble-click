import React, { useEffect, useState } from 'react';
import { Button, Form, Row, Col, Alert, Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { sucursalesAPI } from '../services/api';

interface Sucursal {
  id_sucursal: number;
  id_muebleria: number;
  nombre_sucursal: string;
  calle_numero: string;
  id_municipio: number;
  telefono?: string | null;
  municipio_nombre?: string;
  estado_nombre?: string;
}

interface Props {
  idMuebleria: number | null;
}

const emptyForm = {
  nombre_sucursal: '',
  calle_numero: '',
  estado_nombre: '',
  municipio_nombre: '',
  telefono: '',
};

const SucursalesManager: React.FC<Props> = ({ idMuebleria }) => {
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSucursales = async () => {
    if (!idMuebleria) return;
    setLoading(true);
    const resp = await sucursalesAPI.getByMuebleria(idMuebleria);
    if (resp.success && resp.data) setSucursales(resp.data as Sucursal[]);
    setLoading(false);
  };

  useEffect(() => {
    loadSucursales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idMuebleria]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError(null);
  };

  const startEdit = (s: Sucursal) => {
    setEditingId(s.id_sucursal);
    setShowForm(true);
    setForm({
      nombre_sucursal: s.nombre_sucursal,
      calle_numero: s.calle_numero,
      estado_nombre: s.estado_nombre || '',
      municipio_nombre: s.municipio_nombre || '',
      telefono: s.telefono || '',
    });
  };

  const handleChange = (e: React.ChangeEvent<any>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && (e as any).preventDefault) (e as any).preventDefault();
    if (e && (e as any).stopPropagation) (e as any).stopPropagation();
    if (!idMuebleria) {
      setError('Primero guarda la mueblería para poder agregar sucursales.');
      return;
    }
    if (!form.nombre_sucursal || !form.calle_numero || !form.estado_nombre || !form.municipio_nombre) {
      setError('Completa nombre, dirección, estado y municipio.');
      return;
    }
    setSaving(true);
    setError(null);
    const payload: any = {
      id_muebleria: idMuebleria,
      nombre_sucursal: form.nombre_sucursal,
      calle_numero: form.calle_numero,
      estado_nombre: form.estado_nombre.trim(),
      municipio_nombre: form.municipio_nombre.trim(),
      telefono: form.telefono || null,
    };
    const resp = editingId
      ? await sucursalesAPI.update(editingId, payload)
      : await sucursalesAPI.create(payload);
    setSaving(false);
    console.log('[SucursalesManager] resp:', resp, 'payload:', payload);
    if (resp.success) {
      toast.success(editingId ? 'Sucursal actualizada' : 'Sucursal agregada');
      resetForm();
      setShowForm(false);
      await loadSucursales();
    } else {
      setError(resp.error || 'Error al guardar sucursal');
      toast.error(resp.error || 'Error al guardar sucursal');
    }
  };

  const handleDelete = async (s: Sucursal) => {
    if (!window.confirm(`¿Eliminar la sucursal "${s.nombre_sucursal}"?`)) return;
    const resp = await sucursalesAPI.delete(s.id_sucursal);
    if (resp.success) {
      toast.success('Sucursal eliminada');
      loadSucursales();
    } else {
      toast.error(resp.error || 'Error al eliminar');
    }
  };

  if (!idMuebleria) {
    return (
      <Alert variant="info" className="mb-0">
        <i className="bi bi-info-circle me-2"></i>
        Guarda primero la mueblería y luego podrás agregar sucursales.
      </Alert>
    );
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="mb-0">
          <i className="bi bi-geo-alt-fill me-2" style={{ color: '#6B8E6B' }}></i>
          Sucursales ({sucursales.length})
        </h6>
        <Button
          size="sm"
          type="button"
          variant={showForm ? 'outline-secondary' : 'outline-primary'}
          onClick={() => { setShowForm(v => !v); resetForm(); }}
        >
          {showForm ? <><i className="bi bi-x"></i> Cancelar</> : <><i className="bi bi-plus-lg"></i> Nueva Sucursal</>}
        </Button>
      </div>

      {loading && <Spinner animation="border" size="sm" />}

      {!loading && sucursales.length === 0 && !showForm && (
        <Alert variant="light" className="text-center mb-3">
          Aún no hay sucursales. Agrega la primera.
        </Alert>
      )}

      {!loading && sucursales.length > 0 && (
        <div className="d-flex flex-column gap-2 mb-3">
          {sucursales.map(s => (
            <div
              key={s.id_sucursal}
              className="d-flex align-items-center justify-content-between p-2 rounded"
              style={{ border: '1px solid rgba(0,0,0,.08)', background: '#fafafa' }}
            >
              <div style={{ minWidth: 0 }}>
                <div className="fw-semibold text-truncate">
                  <i className="bi bi-shop me-2" style={{ color: '#6B8E6B' }}></i>
                  {s.nombre_sucursal}
                </div>
                <small className="text-muted d-block text-truncate">
                  {s.calle_numero} — {s.municipio_nombre}, {s.estado_nombre}
                </small>
                {s.telefono && <small className="text-muted"><i className="bi bi-telephone me-1"></i>{s.telefono}</small>}
              </div>
              <div className="d-flex gap-1">
                <Button size="sm" type="button" variant="outline-primary" onClick={() => startEdit(s)}>
                  <i className="bi bi-pencil"></i>
                </Button>
                <Button size="sm" type="button" variant="outline-danger" onClick={() => handleDelete(s)}>
                  <i className="bi bi-trash"></i>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="p-3 rounded" style={{ border: '1px solid rgba(107,142,107,.3)', background: 'rgba(107,142,107,.05)' }}>
          {error && <Alert variant="danger" className="py-2">{error}</Alert>}
          <Row>
            <Col md={6}>
              <Form.Group className="mb-2">
                <Form.Label className="small mb-1">Nombre de la sucursal *</Form.Label>
                <Form.Control size="sm" name="nombre_sucursal" value={form.nombre_sucursal} onChange={handleChange} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-2">
                <Form.Label className="small mb-1">Teléfono</Form.Label>
                <Form.Control size="sm" name="telefono" value={form.telefono} onChange={handleChange} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-2">
            <Form.Label className="small mb-1">Calle y número *</Form.Label>
            <Form.Control size="sm" name="calle_numero" value={form.calle_numero} onChange={handleChange} />
          </Form.Group>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-2">
                <Form.Label className="small mb-1">Estado *</Form.Label>
                <Form.Control
                  size="sm"
                  name="estado_nombre"
                  value={form.estado_nombre}
                  onChange={handleChange}
                  placeholder="Ej. Jalisco"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-2">
                <Form.Label className="small mb-1">Municipio *</Form.Label>
                <Form.Control
                  size="sm"
                  name="municipio_nombre"
                  value={form.municipio_nombre}
                  onChange={handleChange}
                  placeholder="Ej. Guadalajara"
                />
              </Form.Group>
            </Col>
          </Row>
          <div className="d-flex justify-content-end gap-2 mt-2">
            <Button size="sm" variant="secondary" type="button" onClick={() => { setShowForm(false); resetForm(); }}>
              Cancelar
            </Button>
            <Button size="sm" variant="primary" type="button" onClick={(e) => handleSubmit(e)} disabled={saving}>
              {saving ? 'Guardando...' : (editingId ? 'Actualizar' : 'Agregar')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SucursalesManager;
