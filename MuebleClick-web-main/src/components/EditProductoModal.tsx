import React, { useEffect, useState } from 'react';
import { Modal, Button, Form, Row, Col, Alert } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { productosAPI } from '../services/api';
import { Producto } from '../types';
import { compressImageToDataUrl } from '../utils/imageUtils';

interface Props {
  show: boolean;
  onHide: () => void;
  producto: Producto | null;
  onSaved?: (updated: Producto) => void;
}

const EditProductoModal: React.FC<Props> = ({ show, onHide, producto, onSaved }) => {
  const [form, setForm] = useState<Partial<Producto>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (producto) {
      setForm({
        sku: producto.sku || '',
        nombre: producto.nombre || '',
        descripcion: producto.descripcion || '',
        categoria: producto.categoria || '',
        precio_venta: producto.precio_venta || 0,
        material: producto.material || '',
        color: producto.color || '',
        medidas: producto.medidas || '',
        peso_kg: producto.peso_kg || 0,
        imagen_url: producto.imagen_url || '',
      });
      setError(null);
    }
  }, [producto]);

  if (!producto) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setForm(prev => ({ ...prev, [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value }));
  };

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file, 1200, 0.75);
      setForm(prev => ({ ...prev, imagen_url: dataUrl }));
    } catch (err: any) {
      setError(err?.message || 'No se pudo procesar la imagen');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const response = await productosAPI.update(producto.id_producto, form);
    setSaving(false);
    if (response.success && response.data) {
      toast.success('Producto actualizado');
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
          Editar Producto
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          {form.imagen_url && (
            <div className="text-center mb-3">
              <img
                src={form.imagen_url}
                alt="Imagen actual"
                style={{ maxHeight: 150, borderRadius: 8 }}
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
          )}
          <Row>
            <Col md={8}>
              <Form.Group className="mb-3">
                <Form.Label>Nombre *</Form.Label>
                <Form.Control name="nombre" value={form.nombre || ''} onChange={handleChange} required />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>SKU</Form.Label>
                <Form.Control name="sku" value={form.sku || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>
              <i className="bi bi-image me-1"></i>
              Imagen del Producto
            </Form.Label>
            <div className="d-flex gap-2 mb-2">
              <Form.Control
                type="file"
                accept="image/*"
                onChange={handlePickFile}
              />
            </div>
            <Form.Control
              name="imagen_url"
              value={form.imagen_url || ''}
              onChange={handleChange}
              placeholder="O pega una URL / ruta local (/mueblerias/1/producto1.jpg)"
            />
            <Form.Text className="text-muted">
              Elige una imagen del dispositivo o pega una URL/ruta local
            </Form.Text>
          </Form.Group>
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Categoría</Form.Label>
                <Form.Control name="categoria" value={form.categoria || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Material</Form.Label>
                <Form.Control name="material" value={form.material || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Color</Form.Label>
                <Form.Control name="color" value={form.color || ''} onChange={handleChange} />
              </Form.Group>
            </Col>
          </Row>
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Precio Venta *</Form.Label>
                <Form.Control type="number" step="0.01" name="precio_venta" value={form.precio_venta ?? ''} onChange={handleChange} required />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Peso (kg)</Form.Label>
                <Form.Control type="number" step="0.01" name="peso_kg" value={form.peso_kg ?? ''} onChange={handleChange} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Medidas</Form.Label>
                <Form.Control name="medidas" value={form.medidas || ''} onChange={handleChange} placeholder="120x60x80 cm" />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>Descripción</Form.Label>
            <Form.Control as="textarea" rows={3} name="descripcion" value={form.descripcion || ''} onChange={handleChange} />
          </Form.Group>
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

export default EditProductoModal;
