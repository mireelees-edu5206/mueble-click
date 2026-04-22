import React, { useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { pedidosAPI } from '../services/api';
import toast from 'react-hot-toast';

export const Checkout: React.FC = () => {
  const { items, total, total_items, clearCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate(); 

  const [formData, setFormData] = useState({
    nombre: user?.nombre || '',
    correo: user?.correo || '',
    telefono: user?.telefono || '',
    calle_numero: '',
    colonia: '',
    ciudad: '',
    estado: '',
    codigo_postal: '',
    referencias: '',
    tipo_entrega: 'envio_domicilio',
    metodo_pago: 'tarjeta',
    numero_tarjeta: '',
    titular: '',
    vencimiento: '',
    cvv: '',
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(price);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nombre.trim()) newErrors.nombre = 'Nombre requerido';
    if (!formData.correo.trim()) newErrors.correo = 'Correo requerido';
    if (!formData.telefono.trim()) newErrors.telefono = 'Telefono requerido';

    if (formData.tipo_entrega === 'envio_domicilio') {
      if (!formData.calle_numero.trim()) newErrors.calle_numero = 'Direccion requerida';
      if (!formData.ciudad.trim()) newErrors.ciudad = 'Ciudad requerida';
      if (!formData.estado.trim()) newErrors.estado = 'Estado requerido';
      if (!formData.codigo_postal.trim()) newErrors.codigo_postal = 'Codigo postal requerido';
    }

    if (formData.metodo_pago === 'tarjeta') {
      if (!formData.numero_tarjeta.trim()) newErrors.numero_tarjeta = 'Numero de tarjeta requerido';
      if (!formData.titular.trim()) newErrors.titular = 'Titular requerido';
      if (!formData.vencimiento.trim()) newErrors.vencimiento = 'Vencimiento requerido';
      if (!formData.cvv.trim()) newErrors.cvv = 'CVV requerido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const pedidoData = {
        tipo_entrega: formData.tipo_entrega,
        direccion: formData.tipo_entrega === 'envio_domicilio' ? {
          calle_numero: formData.calle_numero,
          colonia: formData.colonia,
          ciudad: formData.ciudad,
          estado: formData.estado,
          codigo_postal: formData.codigo_postal,
          referencias: formData.referencias,
        } : null,
        metodo_pago: formData.metodo_pago,
        items: items.map(item => ({
          id_producto: item.producto.id_producto,
          cantidad: item.cantidad,
          precio_unitario: item.producto.precio_venta,
        })),
        total: total,
      };

      const response = await pedidosAPI.createPedido(pedidoData);
      if (response.success) {
        clearCart();
        toast.success('Pedido realizado exitosamente');
        navigate('/pedidos');
      } else {
        toast.error(response.error || 'Error al procesar el pedido');
      }
    } catch (err) {
      toast.error('Error al procesar el pedido');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Container className="py-5 text-center">
        <i className="bi bi-lock text-muted" style={{ fontSize: '4rem' }}></i>
        <h3 className="mt-4">Inicia sesion para continuar</h3>
        <Button variant="primary" size="lg" href="/login" className="mt-3">
          <i className="bi bi-box-arrow-in-right"></i> Iniciar Sesion
        </Button>
      </Container>
    );
  }

  if (items.length === 0) {
    return (
      <Container className="py-5 text-center">
        <i className="bi bi-cart-x text-muted" style={{ fontSize: '4rem' }}></i>
        <h3 className="mt-4">Tu carrito esta vacio</h3>
        <Button variant="primary" size="lg" href="/" className="mt-3">
          <i className="bi bi-shop"></i> Ver Mueblerias
        </Button>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="mb-4">
        <i className="bi bi-credit-card"></i> Finalizar Compra
      </h2>

      <Form onSubmit={handleSubmit}>
        <Row>
          <Col lg={8}>
            {/* Datos personales */}
            <Card className="mb-4">
              <Card.Header>
                <h5 className="mb-0"><i className="bi bi-person"></i> Datos Personales</h5>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Nombre Completo *</Form.Label>
                      <Form.Control
                        type="text"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        isInvalid={!!errors.nombre}
                      />
                      <Form.Control.Feedback type="invalid">{errors.nombre}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Correo Electronico *</Form.Label>
                      <Form.Control
                        type="email"
                        name="correo"
                        value={formData.correo}
                        onChange={handleChange}
                        isInvalid={!!errors.correo}
                      />
                      <Form.Control.Feedback type="invalid">{errors.correo}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Telefono *</Form.Label>
                      <Form.Control
                        type="tel"
                        name="telefono"
                        value={formData.telefono}
                        onChange={handleChange}
                        isInvalid={!!errors.telefono}
                      />
                      <Form.Control.Feedback type="invalid">{errors.telefono}</Form.Control.Feedback>
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Tipo de entrega */}
            <Card className="mb-4">
              <Card.Header>
                <h5 className="mb-0"><i className="bi bi-truck"></i> Tipo de Entrega</h5>
              </Card.Header>
              <Card.Body>
                <Form.Check
                  type="radio"
                  id="envio_domicilio"
                  name="tipo_entrega"
                  value="envio_domicilio"
                  label="Envio a domicilio"
                  checked={formData.tipo_entrega === 'envio_domicilio'}
                  onChange={handleChange}
                  className="mb-2"
                />
                <Form.Check
                  type="radio"
                  id="recoger_tienda"
                  name="tipo_entrega"
                  value="recoger_tienda"
                  label="Recoger en tienda"
                  checked={formData.tipo_entrega === 'recoger_tienda'}
                  onChange={handleChange}
                  className="mb-3"
                />

                {formData.tipo_entrega === 'envio_domicilio' && (
                  <>
                    <hr />
                    <h6 className="mb-3">Direccion de Envio</h6>
                    <Row>
                      <Col md={8}>
                        <Form.Group className="mb-3">
                          <Form.Label>Calle y Numero *</Form.Label>
                          <Form.Control
                            type="text"
                            name="calle_numero"
                            value={formData.calle_numero}
                            onChange={handleChange}
                            isInvalid={!!errors.calle_numero}
                            placeholder="Av. Reforma 123"
                          />
                          <Form.Control.Feedback type="invalid">{errors.calle_numero}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group className="mb-3">
                          <Form.Label>Colonia</Form.Label>
                          <Form.Control
                            type="text"
                            name="colonia"
                            value={formData.colonia}
                            onChange={handleChange}
                            placeholder="Colonia"
                          />
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group className="mb-3">
                          <Form.Label>Ciudad *</Form.Label>
                          <Form.Control
                            type="text"
                            name="ciudad"
                            value={formData.ciudad}
                            onChange={handleChange}
                            isInvalid={!!errors.ciudad}
                          />
                          <Form.Control.Feedback type="invalid">{errors.ciudad}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group className="mb-3">
                          <Form.Label>Estado *</Form.Label>
                          <Form.Control
                            type="text"
                            name="estado"
                            value={formData.estado}
                            onChange={handleChange}
                            isInvalid={!!errors.estado}
                          />
                          <Form.Control.Feedback type="invalid">{errors.estado}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group className="mb-3">
                          <Form.Label>Codigo Postal *</Form.Label>
                          <Form.Control
                            type="text"
                            name="codigo_postal"
                            value={formData.codigo_postal}
                            onChange={handleChange}
                            isInvalid={!!errors.codigo_postal}
                          />
                          <Form.Control.Feedback type="invalid">{errors.codigo_postal}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={12}>
                        <Form.Group className="mb-3">
                          <Form.Label>Referencias</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            name="referencias"
                            value={formData.referencias}
                            onChange={handleChange}
                            placeholder="Entre calles, color de fachada, etc."
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                )}
              </Card.Body>
            </Card>

            {/* Metodo de pago */}
            <Card className="mb-4">
              <Card.Header>
                <h5 className="mb-0"><i className="bi bi-wallet2"></i> Metodo de Pago</h5>
              </Card.Header>
              <Card.Body>
                <Form.Check
                  type="radio"
                  id="tarjeta"
                  name="metodo_pago"
                  value="tarjeta"
                  label="Tarjeta de credito / debito"
                  checked={formData.metodo_pago === 'tarjeta'}
                  onChange={handleChange}
                  className="mb-2"
                />
                <Form.Check
                  type="radio"
                  id="efectivo"
                  name="metodo_pago"
                  value="efectivo"
                  label="Pago en efectivo (al recibir)"
                  checked={formData.metodo_pago === 'efectivo'}
                  onChange={handleChange}
                  className="mb-2"
                />
                <Form.Check
                  type="radio"
                  id="transferencia"
                  name="metodo_pago"
                  value="transferencia"
                  label="Transferencia bancaria"
                  checked={formData.metodo_pago === 'transferencia'}
                  onChange={handleChange}
                  className="mb-3"
                />

                {formData.metodo_pago === 'tarjeta' && (
                  <>
                    <hr />
                    <Row>
                      <Col md={8}>
                        <Form.Group className="mb-3">
                          <Form.Label>Numero de Tarjeta *</Form.Label>
                          <Form.Control
                            type="text"
                            name="numero_tarjeta"
                            value={formData.numero_tarjeta}
                            onChange={handleChange}
                            isInvalid={!!errors.numero_tarjeta}
                            placeholder="1234 5678 9012 3456"
                            maxLength={19}
                          />
                          <Form.Control.Feedback type="invalid">{errors.numero_tarjeta}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={4}>
                        <Form.Group className="mb-3">
                          <Form.Label>CVV *</Form.Label>
                          <Form.Control
                            type="text"
                            name="cvv"
                            value={formData.cvv}
                            onChange={handleChange}
                            isInvalid={!!errors.cvv}
                            placeholder="123"
                            maxLength={4}
                          />
                          <Form.Control.Feedback type="invalid">{errors.cvv}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Titular *</Form.Label>
                          <Form.Control
                            type="text"
                            name="titular"
                            value={formData.titular}
                            onChange={handleChange}
                            isInvalid={!!errors.titular}
                            placeholder="Nombre del titular"
                          />
                          <Form.Control.Feedback type="invalid">{errors.titular}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Vencimiento *</Form.Label>
                          <Form.Control
                            type="text"
                            name="vencimiento"
                            value={formData.vencimiento}
                            onChange={handleChange}
                            isInvalid={!!errors.vencimiento}
                            placeholder="MM/AA"
                            maxLength={5}
                          />
                          <Form.Control.Feedback type="invalid">{errors.vencimiento}</Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                )}
              </Card.Body>
            </Card>
          </Col>

          {/* Resumen del pedido */}
          <Col lg={4}>
            <Card className="sticky-top" style={{ top: '80px' }}>
              <Card.Header>
                <h5 className="mb-0">Resumen del Pedido</h5>
              </Card.Header>
              <Card.Body>
                {items.map((item) => (
                  <div key={item.producto.id_producto} className="d-flex justify-content-between mb-2">
                    <div>
                      <small>{item.producto.nombre}</small>
                      <br />
                      <small className="text-muted">x{item.cantidad}</small>
                    </div>
                    <small className="text-nowrap">{formatPrice(item.subtotal)}</small>
                  </div>
                ))}

                <hr />
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal ({total_items} productos):</span>
                  <strong>{formatPrice(total)}</strong>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span>Envio:</span>
                  <strong className="text-success">GRATIS</strong>
                </div>
                <hr />
                <div className="d-flex justify-content-between mb-3">
                  <h5 className="mb-0">Total:</h5>
                  <h5 className="text-primary mb-0">{formatPrice(total)}</h5>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  className="w-100"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Procesando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-circle"></i> Confirmar Pedido
                    </>
                  )}
                </Button>

                <div className="mt-3 text-center">
                  <small className="text-muted">
                    <i className="bi bi-shield-check"></i> Compra 100% segura<br />
                    <i className="bi bi-arrow-left"></i>{' '}
                    <a href="/cart">Volver al carrito</a>
                  </small>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Form>
    </Container>
  );
};
