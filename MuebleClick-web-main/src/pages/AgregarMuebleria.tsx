import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { muebleriasAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import SucursalesManager from '../components/SucursalesManager';

interface MuebleriaForm {
  nombre_negocio: string;
  razon_social: string;
  rfc: string;
  direccion_principal: string;
  descripcion: string;
  telefono: string;
  email: string;
  logo_url: string;
}

export const AgregarMuebleria: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role_id === 1;
  const [formData, setFormData] = useState<MuebleriaForm>({
    nombre_negocio: '',
    razon_social: '',
    rfc: '',
    direccion_principal: '',
    descripcion: '',
    telefono: '',
    email: '',
    logo_url: ''
  });

  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdMuebleriaId, setCreatedMuebleriaId] = useState<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { compressImageToDataUrl } = await import('../utils/imageUtils');
      const base64 = await compressImageToDataUrl(file, 800, 0.8);
      setFormData(prev => ({ ...prev, logo_url: base64 }));
    } catch (err: any) {
      alert(err?.message || 'No se pudo procesar la imagen');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const response = await muebleriasAPI.create(formData);
      if (response.success && response.data) {
        setShowSuccess(true);
        setCreatedMuebleriaId((response.data as any).id_muebleria);
      } else {
        setShowError(true);
        setErrorMessage(response.error || 'Error al crear la mueblería');
      }
    } catch (error) {
      setShowError(true);
      setErrorMessage('Error de conexión con el servidor');
    }
  };

  if (!isAdmin) {
    return (
      <Container className="py-5 text-center">
        <i className="bi bi-shield-lock text-danger" style={{ fontSize: '4rem' }}></i>
        <h3 className="mt-3">Acceso Denegado</h3>
        <p className="text-muted">Solo administradores pueden agregar mueblerías.</p>
        <Button variant="primary" onClick={() => navigate('/')}>Volver al Inicio</Button>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow">
            <Card.Header className="bg-success text-white">
              <h4 className="mb-0">Agregar Nueva Mueblería</h4>
            </Card.Header>
            <Card.Body>
              {showSuccess && (
                <Alert variant="success">
                  ¡Mueblería creada exitosamente! Redirigiendo...
                </Alert>
              )}
              
              {showError && (
                <Alert variant="danger">
                  {errorMessage}
                </Alert>
              )}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Nombre del Negocio *</Form.Label>
                  <Form.Control
                    type="text"
                    name="nombre_negocio"
                    value={formData.nombre_negocio}
                    onChange={handleChange}
                    required
                    placeholder="Ej: Muebles Modernos"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Descripción</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="descripcion"
                    value={formData.descripcion}
                    onChange={handleChange}
                    placeholder="Describe tu mueblería..."
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Teléfono</Form.Label>
                  <Form.Control
                    type="tel"
                    name="telefono"
                    value={formData.telefono}
                    onChange={handleChange}
                    placeholder="55-1234-5678"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="contacto@muebleria.com"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Razon Social</Form.Label>
                  <Form.Control
                    type="text"
                    name="razon_social"
                    value={formData.razon_social}
                    onChange={handleChange}
                    placeholder="Razon social legal"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Direccion Principal</Form.Label>
                  <Form.Control
                    type="text"
                    name="direccion_principal"
                    value={formData.direccion_principal}
                    onChange={handleChange}
                    placeholder="Av. Reforma 123, CDMX"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Logo (imagen)</Form.Label>
                  <Form.Control type="file" accept="image/*" onChange={handleLogoUpload} />
                  {formData.logo_url && (
                    <div className="mt-2 text-center">
                      <img src={formData.logo_url} alt="Logo" style={{ maxHeight: '120px', maxWidth: '100%', borderRadius: '8px', border: '1px solid #d0d0d0' }} />
                    </div>
                  )}
                </Form.Group>

                <div className="d-grid gap-2">
                  <Button variant="success" type="submit" disabled={!!createdMuebleriaId}>
                    {createdMuebleriaId ? 'Mueblería creada ✓' : 'Crear Mueblería'}
                  </Button>
                  <Button variant="outline-secondary" onClick={() => navigate('/')}>
                    {createdMuebleriaId ? 'Volver al Inicio' : 'Cancelar'}
                  </Button>
                </div>
              </Form>

              {createdMuebleriaId && (
                <>
                  <hr className="my-4" />
                  <h5>
                    <i className="bi bi-geo-alt-fill me-2" style={{ color: '#6B8E6B' }}></i>
                    Agrega sucursales
                  </h5>
                  <p className="text-muted small">
                    Ahora puedes registrar las sucursales de esta mueblería. También puedes hacerlo más tarde desde el botón "Editar" en la tarjeta.
                  </p>
                  <SucursalesManager idMuebleria={createdMuebleriaId} />
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};
