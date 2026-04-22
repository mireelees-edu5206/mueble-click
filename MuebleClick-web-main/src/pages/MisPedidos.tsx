import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Badge, Button } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';
import { pedidosAPI } from '../services/api';

const estadoColor: Record<string, string> = {
  pendiente: 'warning',
  confirmado: 'info',
  preparando: 'primary',
  enviado: 'secondary',
  entregado: 'success',
  cancelado: 'danger',
};

const estadoLabel: Record<string, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  preparando: 'Preparando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

export const MisPedidos: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [pedidos, setPedidos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadPedidos = async () => {
      try {
        setLoading(true);
        const response = await pedidosAPI.getPedidos(1, 50);
        if (response.success && response.data) {
          const data = response.data;
          // data puede ser array directo o paginado
          if (Array.isArray(data)) {
            setPedidos(data);
          } else if (data.data && Array.isArray(data.data)) {
            setPedidos(data.data);
          } else {
            setPedidos([]);
          }
        }
      } catch (err) {
        setError('Error al cargar los pedidos');
      } finally {
        setLoading(false);
      }
    };

    loadPedidos();
  }, [isAuthenticated]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(price);
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isAuthenticated) {
    return (
      <Container className="py-5 text-center">
        <i className="bi bi-lock text-muted" style={{ fontSize: '4rem' }}></i>
        <h3 className="mt-4">Inicia sesion para ver tus pedidos</h3>
        <Button variant="primary" size="lg" href="/login" className="mt-3">
          <i className="bi bi-box-arrow-in-right"></i> Iniciar Sesion
        </Button>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
        <p className="mt-3">Cargando pedidos...</p>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="mb-4">
        <i className="bi bi-box-seam"></i> Mis Pedidos
        {pedidos.length > 0 && (
          <small className="text-muted ms-2">({pedidos.length})</small>
        )}
      </h2>

      {error && (
        <div className="alert alert-danger">
          <i className="bi bi-exclamation-triangle"></i> {error}
        </div>
      )}

      {pedidos.length === 0 ? (
        <div className="text-center py-5">
          <i className="bi bi-box text-muted" style={{ fontSize: '5rem' }}></i>
          <h3 className="mt-4">No tienes pedidos aun</h3>
          <p className="text-muted">Cuando realices una compra, aparecera aqui.</p>
          <Button variant="primary" size="lg" href="/">
            <i className="bi bi-shop"></i> Explorar Mueblerias
          </Button>
        </div>
      ) : (
        <Row>
          {pedidos.map((pedido: any) => (
            <Col md={12} key={pedido.id_pedido} className="mb-3">
              <Card>
                <Card.Body>
                  <Row className="align-items-center">
                    <Col md={2}>
                      <small className="text-muted">Pedido</small>
                      <h5 className="mb-0">#{pedido.id_pedido}</h5>
                    </Col>
                    <Col md={3}>
                      <small className="text-muted">Fecha</small>
                      <p className="mb-0">{formatDate(pedido.fecha_pedido)}</p>
                    </Col>
                    <Col md={2}>
                      <small className="text-muted">Entrega</small>
                      <p className="mb-0">
                        {pedido.tipo_entrega === 'envio_domicilio' ? (
                          <><i className="bi bi-truck"></i> Domicilio</>
                        ) : (
                          <><i className="bi bi-shop"></i> Tienda</>
                        )}
                      </p>
                    </Col>
                    <Col md={2}>
                      <small className="text-muted">Estado</small>
                      <div>
                        <Badge bg={estadoColor[pedido.estado_pedido] || 'secondary'}>
                          {estadoLabel[pedido.estado_pedido] || pedido.estado_pedido}
                        </Badge>
                      </div>
                    </Col>
                    <Col md={2}>
                      <small className="text-muted">Total</small>
                      <h5 className="text-primary mb-0">{formatPrice(parseFloat(pedido.total))}</h5>
                    </Col>
                    <Col md={1} className="text-end">
                      <Button
                        variant="outline-primary"
                        size="sm"
                        title="Ver detalle"
                        onClick={() => {/* future: navigate to detail */}}
                      >
                        <i className="bi bi-eye"></i>
                      </Button>
                    </Col>
                  </Row>

                  {/* Detalle de productos si existe */}
                  {pedido.detalles && pedido.detalles.length > 0 && (
                    <div className="mt-3 pt-3 border-top">
                      {pedido.detalles.map((det: any, idx: number) => (
                        <div key={idx} className="d-flex justify-content-between align-items-center mb-1">
                          <span>
                            <small>{det.nombre_producto || `Producto #${det.id_producto}`}</small>
                            <small className="text-muted"> x{det.cantidad}</small>
                          </span>
                          <small>{formatPrice(parseFloat(det.subtotal))}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
};
