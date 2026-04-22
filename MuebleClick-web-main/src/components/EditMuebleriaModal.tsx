import React, { useEffect, useState } from 'react';
import { Modal, Button, Form, Row, Col, Alert } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { muebleriasAPI } from '../services/api';
import { Muebleria } from '../types';
import { compressImageToDataUrl } from '../utils/imageUtils';
import SucursalesManager from './SucursalesManager';

interface Props {
  show: boolean;
  onHide: () => void;
  muebleria: Muebleria | null;
  onSaved?: (updated: Muebleria) => void;
}

const EditMuebleriaModal: React.FC<Props> = ({ show, onHide, muebleria, onSaved }) => {
  const [form, setForm] = useState<Partial<Muebleria>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (muebleria) {
      setForm({
        nombre_negocio: muebleria.nombre_negocio || '',
        razon_social: muebleria.razon_social || '',
        rfc: muebleria.rfc || '',
        direccion_principal: muebleria.direccion_principal || '',
        descripcion: muebleria.descripcion || '',
        telefono: muebleria.telefono || '',
        email: muebleria.email || '',
        logo_url: muebleria.logo_url || '',
      });
      setError(null);
    }
  }, [muebleria]);

  if (!muebleria) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 800, 0.8);
      setForm(prev => ({ ...prev, logo_url: dataUrl }));
    } catch (err: any) {
      setError(err?.message || 'No se pudo procesar la imagen');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const response = await muebleriasAPI.update(muebleria.id_muebleria, form);
    setSaving(false);
    if (response.success && response.data) {
      toast.success('Mueblería actualizada');
      onSaved?.(response.data);
      onHide();
    } else {
      setError(response.error || 'Error al actualizar');
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="bi bi-pencil-square me-2"></i>
          Editar Mueblería
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {form.logo_url && (
            <div className="text-center mb-3">
              <img
                src={form.logo_url}
                alt="Logo actual"
                style={{ maxHeight: 120, borderRadius: 8 }}
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
          )}
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Nombre del negocio *</Form.Label>
                <Form.Control name="nombre_negocio" value={form.nombre_negocio || ''} onChange={handleChange} required />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Razón Social</Form.Label>
                <Form.Control name="razon_social" value={form.razon_social || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>RFC</Form.Label>
                <Form.Control name="rfc" value={form.rfc || ''} onChange={handleChange} maxLength={13} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Teléfono</Form.Label>
                <Form.Control name="telefono" value={form.telefono || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control type="email" name="email" value={form.email || ''} onChange={handleChange} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Dirección Principal</Form.Label>
            <Form.Control name="direccion_principal" value={form.direccion_principal || ''} onChange={handleChange} />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>
              <i className="bi bi-image me-1"></i>
              Logo de la Mueblería
            </Form.Label>
            <div className="d-flex gap-2 mb-2">
              <Form.Control
                type="file"
                accept="image/*"
                onChange={handlePickFile}
              />
            </div>
            <Form.Control
              name="logo_url"
              value={form.logo_url || ''}
              onChange={handleChange}
              placeholder="O pega una URL / ruta local (/images/muebleria1/logo.jpg)"
            />
            <Form.Text className="text-muted">
              Elige una imagen del dispositivo o pega una URL/ruta local
            </Form.Text>
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Descripción</Form.Label>
            <Form.Control as="textarea" rows={3} name="descripcion" value={form.descripcion || ''} onChange={handleChange} />
          </Form.Group>

          <hr />
          <SucursalesManager idMuebleria={muebleria?.id_muebleria || null} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide} disabled={saving}>Cancelar</Button>
          <Button variant="primary" type="submit" disabled={saving}>
            {saving ? (<><span className="spinner-border spinner-border-sm me-2"></span>Guardando…</>) : 'Guardar Cambios'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default EditMuebleriaModal;
