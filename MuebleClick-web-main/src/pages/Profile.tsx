import React, { useMemo, useState } from 'react';
import { Container, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export const Profile: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const [formData, setFormData] = useState({
    nombre: user?.nombre || '',
    correo: user?.correo || '',
    telefono: user?.telefono || '',
    direccion_principal: user?.direccion_principal || '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initials = useMemo(() => {
    const name = (user?.nombre || '').trim();
    if (!name) return 'MC';
    const parts = name.split(/\s+/);
    return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
  }, [user?.nombre]);

  const memberSince = user?.fecha_registro
    ? new Date(user.fecha_registro).toLocaleDateString('es-MX', { month: 'short', year: 'numeric' })
    : '—';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      updateUser(formData);
      setMessage('Perfil actualizado correctamente');
    } catch {
      setError('Error al actualizar el perfil');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-5">
      {/* HERO */}
      <div className="profile-hero anim-fade-up mb-5">
        <span className="deco-dots" />
        <Row className="align-items-center g-4" style={{ position: 'relative', zIndex: 1 }}>
          <Col md="auto" className="text-center">
            <div className="profile-avatar-v2 anim-float">{initials}</div>
          </Col>
          <Col>
            <p className="mb-1 anim-slide-right" style={{ opacity: 0.85, fontSize: '.85rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
              <i className="bi bi-stars me-2"></i>Mi Perfil
            </p>
            <h1 className="anim-slide-right anim-delay-1 mb-2" style={{ fontWeight: 800, fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>
              Hola, {user?.nombre?.split(' ')[0] || 'Usuario'} 👋
            </h1>
            <p className="anim-slide-right anim-delay-2 mb-3" style={{ opacity: 0.9, maxWidth: 520 }}>
              Gestiona tu información, revisa tus pedidos y configura tu cuenta desde un solo lugar.
            </p>
            <Row className="g-2 anim-fade-up anim-delay-3" style={{ maxWidth: 560 }}>
              <Col xs={6} md={3}>
                <div className="profile-stat">
                  <p className="profile-stat-label">Rol</p>
                  <p className="profile-stat-value">{user?.role_nombre || '—'}</p>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="profile-stat">
                  <p className="profile-stat-label">Miembro</p>
                  <p className="profile-stat-value">{memberSince}</p>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="profile-stat">
                  <p className="profile-stat-label">Puntos</p>
                  <p className="profile-stat-value">{user?.puntos ?? 0}</p>
                </div>
              </Col>
              <Col xs={6} md={3}>
                <div className="profile-stat">
                  <p className="profile-stat-label">Estado</p>
                  <p className="profile-stat-value" style={{ color: user?.activo ? '#4ade80' : '#fca5a5' }}>
                    {user?.activo ? 'Activo' : 'Inactivo'}
                  </p>
                </div>
              </Col>
            </Row>
          </Col>
        </Row>
      </div>

      <Row className="g-4">
        {/* FORM */}
        <Col lg={8}>
          <div className="profile-card-v2 anim-slide-left anim-delay-2">
            <div className="profile-card-header">
              <i className="bi bi-person-lines-fill"></i>
              <span>Información Personal</span>
            </div>
            <div className="profile-card-body">
              {message && (
                <Alert variant="success" className="anim-fade-down">
                  <i className="bi bi-check-circle me-2"></i>{message}
                </Alert>
              )}
              {error && (
                <Alert variant="danger" className="anim-fade-down">
                  <i className="bi bi-exclamation-triangle me-2"></i>{error}
                </Alert>
              )}

              <Form onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="nombre">
                      <Form.Label><i className="bi bi-person me-1"></i>Nombre Completo</Form.Label>
                      <Form.Control
                        type="text"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        required
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="correo">
                      <Form.Label><i className="bi bi-envelope me-1"></i>Correo Electrónico</Form.Label>
                      <Form.Control
                        type="email"
                        name="correo"
                        value={formData.correo}
                        onChange={handleChange}
                        required
                        disabled
                      />
                      <Form.Text className="text-muted">El correo no se puede modificar.</Form.Text>
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="telefono">
                      <Form.Label><i className="bi bi-telephone me-1"></i>Teléfono</Form.Label>
                      <Form.Control
                        type="tel"
                        name="telefono"
                        value={formData.telefono}
                        onChange={handleChange}
                        placeholder="55-1234-5678"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3" controlId="direccion">
                      <Form.Label><i className="bi bi-geo-alt me-1"></i>Dirección Principal</Form.Label>
                      <Form.Control
                        type="text"
                        name="direccion_principal"
                        value={formData.direccion_principal}
                        onChange={handleChange}
                        placeholder="Calle, número, colonia"
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <div className="d-flex justify-content-end mt-2">
                  <Button
                    variant="primary"
                    type="submit"
                    disabled={loading}
                    style={{
                      borderRadius: 12,
                      padding: '.65rem 1.6rem',
                      fontWeight: 600,
                      background: 'linear-gradient(135deg, #6B8E6B 0%, #8FA4B8 100%)',
                      border: 'none',
                      boxShadow: '0 8px 20px -8px rgba(107,142,107,.6)',
                    }}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Guardando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check2-circle me-1"></i>
                        Guardar Cambios
                      </>
                    )}
                  </Button>
                </div>
              </Form>
            </div>
          </div>
        </Col>

        {/* SIDE */}
        <Col lg={4}>
          <div className="profile-card-v2 anim-slide-right anim-delay-2 mb-4">
            <div className="profile-card-header">
              <i className="bi bi-shield-check"></i>
              <span>Información de Cuenta</span>
            </div>
            <div className="profile-card-body">
              <div className="profile-info-row">
                <span className="label">ID</span>
                <span className="value">#{user?.id_usuario}</span>
              </div>
              <div className="profile-info-row">
                <span className="label">Rol</span>
                <span className="value">{user?.role_nombre}</span>
              </div>
              <div className="profile-info-row">
                <span className="label">Registro</span>
                <span className="value">
                  {user?.fecha_registro ? new Date(user.fecha_registro).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div className="profile-info-row">
                <span className="label">Estado</span>
                <span className="value">
                  {user?.activo ? (
                    <span className="badge bg-success anim-pulse-glow">Activo</span>
                  ) : (
                    <span className="badge bg-danger">Inactivo</span>
                  )}
                </span>
              </div>
              {user?.puntos !== undefined && (
                <div className="profile-info-row">
                  <span className="label">Puntos</span>
                  <span className="value">{user.puntos} pts</span>
                </div>
              )}
            </div>
          </div>

          <div className="profile-card-v2 anim-slide-right anim-delay-3">
            <div className="profile-card-header">
              <i className="bi bi-lightning-charge"></i>
              <span>Acciones Rápidas</span>
            </div>
            <div className="profile-card-body d-flex flex-column gap-2">
              <a className="profile-quick-btn anim-fade-up anim-delay-3" href="/pedidos">
                <i className="bi bi-box-seam"></i>
                <span>Mis Pedidos</span>
                <i className="bi bi-chevron-right ms-auto" style={{ width: 'auto', height: 'auto', background: 'transparent', color: 'inherit', fontSize: '.9rem' }}></i>
              </a>
              <a className="profile-quick-btn anim-fade-up anim-delay-4" href="/wishlist">
                <i className="bi bi-heart"></i>
                <span>Lista de Deseos</span>
                <i className="bi bi-chevron-right ms-auto" style={{ width: 'auto', height: 'auto', background: 'transparent', color: 'inherit', fontSize: '.9rem' }}></i>
              </a>
              <a className="profile-quick-btn anim-fade-up anim-delay-5" href="/cart">
                <i className="bi bi-cart3"></i>
                <span>Mi Carrito</span>
                <i className="bi bi-chevron-right ms-auto" style={{ width: 'auto', height: 'auto', background: 'transparent', color: 'inherit', fontSize: '.9rem' }}></i>
              </a>
              <button type="button" className="profile-quick-btn danger anim-fade-up anim-delay-6" onClick={handleLogout}>
                <i className="bi bi-box-arrow-right"></i>
                <span>Cerrar Sesión</span>
                <i className="bi bi-chevron-right ms-auto" style={{ width: 'auto', height: 'auto', background: 'transparent', color: 'inherit', fontSize: '.9rem' }}></i>
              </button>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
};
