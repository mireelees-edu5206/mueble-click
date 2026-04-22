import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

interface ProductoForm {
  nombre: string;
  sku: string;
  categoria: string;
  descripcion: string;
  precio_compra: number | string;
  precio_venta: number | string;
  stock_inicial: number | string;
  imagen_url: string;
  id_muebleria: number | string;
  id_sucursal: number | string;
  material: string;
  dimensiones: string;
  peso: number | string;
  color: string;
  garantia: string;
}

// Card header component with icon (defined outside to avoid re-renders)
const CardHeader = ({ icon, title, color = '#6B8E6B' }: { icon: string, title: string, color?: string }) => (
  <div className="product-card-header" style={{
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '24px',
    padding: '14px 18px',
    borderRadius: '10px',
    borderLeft: `4px solid ${color}`
  }}>
    <div style={{
      width: '40px',
      height: '40px',
      borderRadius: '8px',
      background: color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'white',
      flexShrink: 0
    }}>
      <i className={`bi ${icon}`} style={{ fontSize: '1.2rem' }}></i>
    </div>
    <h5 className="product-card-header-title" style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>
      {title}
    </h5>
  </div>
);

// Styled input component (defined outside to avoid losing focus on re-render)
const StyledInput = ({ label, name, type = 'text', value, onChange, error, placeholder, as, rows, step }: any) => (
  <Form.Group className="mb-3">
    <Form.Label style={{ color: '#5a5a5a', fontWeight: '500', fontSize: '0.85rem', marginBottom: '6px' }}>
      {label}
    </Form.Label>
    <Form.Control
      as={as}
      rows={rows}
      type={type}
      name={name}
      value={value}
      onChange={onChange}
      isInvalid={!!error}
      placeholder={placeholder}
      step={step}
      style={{ 
        borderRadius: '8px', 
        padding: '10px 14px',
        border: '1px solid #d0d0d0',
        fontSize: '0.9rem',
        background: '#fafafa'
      }}
    />
    <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
  </Form.Group>
);

// Styled select component (defined outside to avoid losing focus on re-render)
const StyledSelect = ({ label, name, value, onChange, error, options }: any) => (
  <Form.Group className="mb-3">
    <Form.Label style={{ color: '#5a5a5a', fontWeight: '500', fontSize: '0.85rem', marginBottom: '6px' }}>
      {label}
    </Form.Label>
    <Form.Select
      name={name}
      value={value}
      onChange={onChange}
      isInvalid={!!error}
      style={{ 
        borderRadius: '8px', 
        padding: '10px 14px',
        border: '1px solid #d0d0d0',
        fontSize: '0.9rem',
        background: '#fafafa',
        cursor: 'pointer'
      }}
    >
      <option value="">Selecciona...</option>
      {options.map((opt: any) => (<option key={typeof opt === 'object' ? opt.value : opt} value={typeof opt === 'object' ? opt.value : opt}>{typeof opt === 'object' ? opt.label : opt}</option>))}
    </Form.Select>
    <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
  </Form.Group>
);

export const AgregarProducto: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useTheme();
  const isAdmin = user?.role_id === 1;

  const [formData, setFormData] = useState<ProductoForm>({
    nombre: '',
    sku: '',
    categoria: '',
    descripcion: '',
    precio_compra: '',
    precio_venta: '',
    stock_inicial: '',
    imagen_url: '',
    id_muebleria: '',
    id_sucursal: '',
    material: '',
    dimensiones: '',
    peso: '',
    color: '',
    garantia: ''
  });

  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof ProductoForm, string>>>({});
  const [sucursales, setSucursales] = useState<any[]>([]);
  const [mueblerias, setMueblerias] = useState<any[]>([]);

  const categorias = [
    'Sofás', 'Sillas', 'Mesas', 'Camas', 'Armarios', 'Escritorios', 
    'Librerías', 'Sillones', 'Reclinables', 'Comedores', 'Recámaras', 'Oficina'
  ];

  const materiales = [
    'Madera', 'Metal', 'Cuero', 'Tela', 'Vidrio', 'Plástico', 
    'Madera y Metal', 'Cuero Sintético', 'Tela Premium', 'Madera Sólida'
  ];

  const colores = [
    'Negro', 'Blanco', 'Marrón', 'Gris', 'Beige', 'Azul', 'Verde', 'Rojo', 'Dorado', 'Plata'
  ];

  // Cargar mueblerías al inicio
  useEffect(() => {
    const loadMueblerias = async () => {
      try {
        const response = await fetch('http://localhost:8004/api/mueblerias');
        const data = await response.json();
        if (data.success && data.data) {
          setMueblerias(data.data);
        }
      } catch (err) {
        console.error('Error al cargar mueblerías:', err);
      }
    };
    loadMueblerias();
  }, []);

  // Cargar sucursales cuando cambie la mueblería seleccionada
  useEffect(() => {
    if (!formData.id_muebleria) {
      setSucursales([]);
      return;
    }
    const loadSucursales = async () => {
      try {
        const response = await fetch(`http://localhost:8004/api/sucursales/muebleria/${formData.id_muebleria}`);
        const data = await response.json();
        if (data.success && data.data) {
          setSucursales(data.data);
        }
      } catch (err) {
        console.error('Error al cargar sucursales:', err);
      }
    };
    loadSucursales();
  }, [formData.id_muebleria]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Limpiar error del campo
    if (errors[name as keyof ProductoForm]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }

    // Si cambia mueblería, resetear sucursal
    if (name === 'id_muebleria') {
      setFormData(prev => ({ ...prev, id_muebleria: value, id_sucursal: '' }));
    }
  };

  const validateForm = (): Partial<Record<keyof ProductoForm, string>> => {
    const newErrors: Partial<Record<keyof ProductoForm, string>> = {};

    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.sku.trim()) newErrors.sku = 'El SKU es requerido';
    if (!formData.categoria) newErrors.categoria = 'La categoría es requerida';
    if (!formData.descripcion.trim()) newErrors.descripcion = 'La descripción es requerida';
    if (!formData.precio_venta || parseFloat(String(formData.precio_venta)) <= 0) newErrors.precio_venta = 'El precio de venta debe ser mayor a 0';
    if (formData.stock_inicial !== '' && parseFloat(String(formData.stock_inicial)) < 0) newErrors.stock_inicial = 'El stock no puede ser negativo';
    if (!formData.id_muebleria) newErrors.id_muebleria = 'Selecciona una mueblería';
    // Solo exigir sucursal si la mueblería seleccionada tiene sucursales
    if (sucursales.length > 0 && !formData.id_sucursal) {
      newErrors.id_sucursal = 'Selecciona una sucursal';
    }

    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0) {
      const missing = Object.values(currentErrors).filter(Boolean).join(', ');
      setErrorMessage('Revisa los campos: ' + missing);
      setShowError(true);
      setTimeout(() => setShowError(false), 5000);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      // 1. Crear el producto
      const prodResponse = await fetch('http://localhost:8004/api/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          nombre: formData.nombre,
          sku: formData.sku,
          descripcion: formData.descripcion,
          categoria: formData.categoria,
          precio_venta: parseFloat(String(formData.precio_venta)),
          id_muebleria: parseInt(String(formData.id_muebleria)),
          material: formData.material,
          color: formData.color,
          medidas: formData.dimensiones,
          peso_kg: formData.peso ? parseFloat(String(formData.peso)) : null,
          imagen_url: formData.imagen_url,
          tipo_producto: 'producto_final'
        })
      });
      const prodData = await prodResponse.json();
      
      if (!prodData.success) {
        throw new Error(prodData.error || 'Error al crear producto');
      }

      // 2. Agregar inventario a la sucursal seleccionada
      const idProducto = prodData.data.id_producto;
      const stockInicial = parseInt(String(formData.stock_inicial)) || 0;
      if (stockInicial > 0 && formData.id_sucursal) {
        await fetch('http://localhost:8004/api/inventario', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            id_producto: idProducto,
            id_sucursal: parseInt(String(formData.id_sucursal)),
            cantidad: stockInicial
          })
        });
      }
      
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        navigate('/productos');
      }, 2000);
      
    } catch (error: any) {
      console.error('Error al guardar producto:', error);
      setErrorMessage(error.message || 'Error al guardar producto');
      setShowError(true);
      setTimeout(() => setShowError(false), 5000);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { compressImageToDataUrl } = await import('../utils/imageUtils');
      const base64 = await compressImageToDataUrl(file, 1200, 0.75);
      setFormData(prev => ({ ...prev, imagen_url: base64 }));
    } catch (err: any) {
      alert(err?.message || 'No se pudo procesar la imagen');
    }
  };

  if (!isAdmin) {
    return (
      <Container className="py-5 text-center">
        <i className="bi bi-shield-lock text-danger" style={{ fontSize: '4rem' }}></i>
        <h3 className="mt-3">Acceso Denegado</h3>
        <p className="text-muted">Solo administradores pueden agregar productos.</p>
        <Button variant="primary" onClick={() => navigate('/')}>Volver al Inicio</Button>
      </Container>
    );
  }

  return (
    <div style={{ background: darkMode ? '#1a1a2e' : '#f0f0e8', minHeight: '100vh', padding: '30px' }}>
      <Container fluid style={{ maxWidth: '1400px' }}>
        {/* Top Stats Bar */}
        <Row className="mb-4">
          <Col>
            <div style={{
              display: 'flex',
              gap: '15px',
              marginBottom: '10px',
              flexWrap: 'wrap'
            }}>
              {[
                { icon: 'bi-box-seam', label: 'Productos Totales', value: '156', color: '#6B8E6B' },
                { icon: 'bi-check-circle', label: 'Activos', value: '142', color: '#8FA4B8' },
                { icon: 'bi-exclamation-triangle', label: 'Stock Bajo', value: '8', color: '#D4C4B0' },
                { icon: 'bi-currency-dollar', label: 'Valor Inventario', value: '$2.4M', color: '#6B8E6B' }
              ].map((stat, idx) => (
                <div key={idx} style={{
                  flex: '1',
                  minWidth: '160px',
                  background: 'white',
                  padding: '16px 20px',
                  borderRadius: '12px',
                  boxShadow: '0 1px 8px rgba(0,0,0,0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    background: stat.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '1.3rem'
                  }}>
                    <i className={stat.icon}></i>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '2px' }}>{stat.label}</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '700', color: '#4a4a4a' }}>{stat.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </Col>
        </Row>

        {showSuccess && (
          <Alert variant="success" className="mb-3" style={{ borderRadius: '10px', border: 'none' }}>
            <i className="bi bi-check-circle me-2"></i> Producto agregado exitosamente
          </Alert>
        )}

        {showError && (
          <Alert variant="danger" className="mb-3" style={{ borderRadius: '10px', border: 'none' }}>
            <i className="bi bi-exclamation-triangle me-2"></i> {errorMessage || 'Error al agregar el producto. Revise los campos.'}
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Row>
            {/* Column 1: Informacion Basica */}
            <Col lg={4} className="mb-4">
              <Card style={{ 
                border: 'none', 
                borderRadius: '16px', 
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                height: '100%'
              }}>
                <Card.Body style={{ padding: '24px' }}>
                  <CardHeader icon="bi-info-circle" title="Informacion Basica" color="#6B8E6B" />
                  
                  <StyledInput
                    label="Nombre del Producto *"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleChange}
                    error={errors.nombre}
                    placeholder="Ej: Sofa Moderno de 3 Plazas"
                  />

                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <div style={{ flex: 1 }}>
                      <StyledInput
                        label="SKU *"
                        name="sku"
                        value={formData.sku}
                        onChange={handleChange}
                        error={errors.sku}
                        placeholder="Ej: SOF-001-MOD"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      size="sm"
                      style={{ marginBottom: 18, whiteSpace: 'nowrap' }}
                      onClick={() => {
                        const id = formData.id_muebleria || 'X';
                        const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
                        const generated = `M${id}-${Date.now().toString().slice(-6)}-${rand}`;
                        setFormData(prev => ({ ...prev, sku: generated }));
                      }}
                    >
                      <i className="bi bi-magic"></i> Generar
                    </Button>
                  </div>

                  <StyledSelect
                    label="Categoria *"
                    name="categoria"
                    value={formData.categoria}
                    onChange={handleChange}
                    error={errors.categoria}
                    options={categorias}
                  />

                  <StyledInput
                    label="Descripcion *"
                    name="descripcion"
                    as="textarea"
                    rows={3}
                    value={formData.descripcion}
                    onChange={handleChange}
                    error={errors.descripcion}
                    placeholder="Describe las caracteristicas..."
                  />
                </Card.Body>
              </Card>
            </Col>

            {/* Column 2: Precios y Stock */}
            <Col lg={4} className="mb-4">
              <Card style={{ 
                border: 'none', 
                borderRadius: '16px', 
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                height: '100%'
              }}>
                <Card.Body style={{ padding: '24px' }}>
                  <CardHeader icon="bi-currency-dollar" title="Precios y Stock" color="#8FA4B8" />
                  
                  <Row>
                    <Col md={6}>
                      <StyledInput
                        label="Precio Compra"
                        name="precio_compra"
                        type="number"
                        step="0.01"
                        value={formData.precio_compra}
                        onChange={handleChange}
                        placeholder="0.00"
                      />
                    </Col>
                    <Col md={6}>
                      <StyledInput
                        label="Precio Venta *"
                        name="precio_venta"
                        type="number"
                        step="0.01"
                        value={formData.precio_venta}
                        onChange={handleChange}
                        error={errors.precio_venta}
                        placeholder="0.00"
                      />
                    </Col>
                  </Row>

                  <StyledInput
                    label="Stock Inicial *"
                    name="stock_inicial"
                    type="number"
                    value={formData.stock_inicial}
                    onChange={handleChange}
                    error={errors.stock_inicial}
                    placeholder="0"
                  />

                  <StyledSelect
                    label="Mueblería *"
                    name="id_muebleria"
                    value={formData.id_muebleria}
                    onChange={handleChange}
                    error={errors.id_muebleria}
                    options={mueblerias.map((m: any) => ({ value: m.id_muebleria, label: m.nombre_negocio }))}
                  />

                  <StyledSelect
                    label="Sucursal *"
                    name="id_sucursal"
                    value={formData.id_sucursal}
                    onChange={handleChange}
                    error={errors.id_sucursal}
                    options={sucursales.map((s: any) => ({ value: s.id_sucursal, label: s.nombre_sucursal }))}
                  />

                  <Form.Group className="mb-3">
                    <Form.Label style={{ color: '#5a5a5a', fontWeight: '500', fontSize: '0.85rem' }}>
                      Subir Imagen
                    </Form.Label>
                    <Form.Control
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ 
                        borderRadius: '8px', 
                        padding: '8px 12px',
                        border: '1px solid #d0d0d0',
                        fontSize: '0.9rem'
                      }}
                    />
                    {formData.imagen_url && (
                      <div className="mt-2 text-center">
                        <img
                          src={formData.imagen_url}
                          alt="Preview"
                          style={{ maxHeight: '150px', maxWidth: '100%', borderRadius: '8px', border: '1px solid #d0d0d0' }}
                        />
                      </div>
                    )}
                  </Form.Group>
                </Card.Body>
              </Card>
            </Col>

            {/* Column 3: Caracteristicas */}
            <Col lg={4} className="mb-4">
              <Card style={{ 
                border: 'none', 
                borderRadius: '16px', 
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                height: '100%'
              }}>
                <Card.Body style={{ padding: '24px' }}>
                  <CardHeader icon="bi-box" title="Caracteristicas" color="#D4C4B0" />
                  
                  <StyledSelect
                    label="Material"
                    name="material"
                    value={formData.material}
                    onChange={handleChange}
                    options={materiales}
                  />

                  <StyledSelect
                    label="Color"
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                    options={colores}
                  />

                  <StyledInput
                    label="Dimensiones"
                    name="dimensiones"
                    value={formData.dimensiones}
                    onChange={handleChange}
                    placeholder="Ej: 200cm x 80cm x 90cm"
                  />

                  <StyledInput
                    label="Peso (kg)"
                    name="peso"
                    type="number"
                    step="0.1"
                    value={formData.peso}
                    onChange={handleChange}
                    placeholder="0.0"
                  />

                  <StyledInput
                    label="Garantia"
                    name="garantia"
                    value={formData.garantia}
                    onChange={handleChange}
                    placeholder="Ej: 2 anos"
                  />
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Action Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: '10px',
            padding: '20px 24px',
            background: 'white',
            borderRadius: '12px',
            boxShadow: '0 1px 8px rgba(0,0,0,0.05)'
          }}>
            <Button 
              variant="light" 
              onClick={() => navigate('/productos')}
              style={{ 
                borderRadius: '8px', 
                padding: '10px 20px',
                fontWeight: '500',
                border: '1px solid #d0d0d0',
                fontSize: '0.9rem'
              }}
            >
              <i className="bi bi-arrow-left me-2"></i> Cancelar
            </Button>
            
            <Button 
              variant="primary" 
              type="submit"
              style={{ 
                borderRadius: '8px', 
                padding: '10px 24px',
                fontWeight: '500',
                background: '#6B8E6B',
                border: 'none',
                fontSize: '0.9rem'
              }}
            >
              <i className="bi bi-check-circle me-2"></i> Agregar Producto
            </Button>
          </div>
        </Form>
      </Container>
    </div>
  );
};
