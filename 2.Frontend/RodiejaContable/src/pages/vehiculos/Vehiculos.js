import React, { useState, useMemo } from 'react';
import { Card, Table, Button, Typography, Input, Select, Tag, Spin, Row, Col, Image, Space, Grid } from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  ReloadOutlined,
  CarOutlined,
  FilterOutlined,
  UpOutlined,
  DownOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useVehiculos } from '../../hooks/useVehiculos';
import { useMarcas } from '../../hooks/useMarcas';
import { useModelos } from '../../hooks/useModelos';
import { formatCurrency } from '../../utils/formatters';
import { formatImageUrl } from '../../utils/imageUtils';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const { useBreakpoint } = Grid;

const Vehiculos = () => {
  const screens = useBreakpoint();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canCreate } = usePermissions('vehiculos_lista');
  const isAdmin = user?.rol === 'ADMIN';
  const tienePermisoCrear = isAdmin || canCreate;

  const [mostrarFiltros, setMostrarFiltros] = useState(true);
  const [filtros, setFiltros] = useState({
    busqueda: '',
    marcaId: null,
    modeloId: null,
    anio: null,
    estado: null,
    traccion: null,
    transmision: null,
    combustible: null,
  });
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  });

  const { data, isLoading, isError, refetch } = useVehiculos({});
  const { data: marcas = [], isLoading: isLoadingMarcas } = useMarcas();
  const { data: modelos = [], isLoading: isLoadingModelos } = useModelos(filtros.marcaId);

  const rawData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const marcaSeleccionada = useMemo(
    () => marcas.find((m) => m.id === filtros.marcaId)?.nombre || null,
    [marcas, filtros.marcaId]
  );

  const modeloSeleccionado = useMemo(
    () => modelos.find((m) => m.id === filtros.modeloId)?.nombre || null,
    [modelos, filtros.modeloId]
  );

  const aniosDisponibles = useMemo(() => {
    const anios = new Set();
    rawData.forEach((v) => {
      if (marcaSeleccionada && (v.marca || '').toLowerCase() !== marcaSeleccionada.toLowerCase()) return;
      if (modeloSeleccionado && (v.modelo || '').toLowerCase() !== modeloSeleccionado.toLowerCase()) return;
      if (v.anio) anios.add(Number(v.anio));
    });
    return Array.from(anios).sort((a, b) => b - a);
  }, [rawData, marcaSeleccionada, modeloSeleccionado]);

  const tableData = useMemo(() => {
    const busquedaNorm = (filtros.busqueda || '').trim().toLowerCase();

    return rawData.filter((v) => {
      if (filtros.estado && (v.estado || '').toUpperCase() !== filtros.estado.toUpperCase()) {
        return false;
      }
      if (marcaSeleccionada && (v.marca || '').toLowerCase() !== marcaSeleccionada.toLowerCase()) {
        return false;
      }
      if (modeloSeleccionado && (v.modelo || '').toLowerCase() !== modeloSeleccionado.toLowerCase()) {
        return false;
      }
      if (filtros.anio && Number(v.anio) !== Number(filtros.anio)) {
        return false;
      }
      if (filtros.traccion && (v.traccion || '').toLowerCase() !== filtros.traccion.toLowerCase()) {
        return false;
      }
      if (filtros.transmision && (v.transmision || '').toLowerCase() !== filtros.transmision.toLowerCase()) {
        return false;
      }
      if (filtros.combustible && (v.combustible || '').toLowerCase() !== filtros.combustible.toLowerCase()) {
        return false;
      }
      if (busquedaNorm) {
        const genStr = typeof v.generacion === 'object' ? v.generacion?.nombre : v.generacion;
        const campos = [
          v.codigoVehiculo,
          v.marca,
          v.modelo,
          genStr,
          v.anio,
          v.estado,
          v.notas,
          v.cilindraje,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!campos.includes(busquedaNorm)) return false;
      }
      return true;
    });
  }, [rawData, filtros, marcaSeleccionada, modeloSeleccionado]);

  const actualizarFiltro = (campo, valor) => {
    setFiltros((prev) => {
      const next = { ...prev, [campo]: valor };
      if (campo === 'marcaId') {
        next.modeloId = null;
      }
      return next;
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      busqueda: '',
      marcaId: null,
      modeloId: null,
      anio: null,
      estado: null,
      traccion: null,
      transmision: null,
      combustible: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const tieneFiltrosActivos = Boolean(
    filtros.busqueda ||
    filtros.marcaId ||
    filtros.modeloId ||
    filtros.anio ||
    filtros.estado ||
    filtros.traccion ||
    filtros.transmision ||
    filtros.combustible
  );

  const handleRefresh = () => {
    refetch();
  };

  const columns = [
    {
      title: 'Imagen',
      key: 'imagenUrl',
      width: 100,
      render: (_, record) => {
        const url = record.imagenUrl || record.imagen_url;
        return url ? (
          <Image
            width={60}
            height={60}
            src={formatImageUrl(url.split(',')[0])} // Toma la primera imagen si hay varias
            alt="Vehículo"
            style={{ objectFit: 'cover', borderRadius: '4px' }}
            fallback="https://via.placeholder.com/60?text=Sin+imagen"
          />
        ) : (
          <div style={{
            width: 60,
            height: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f0f0f0',
            color: '#999',
            fontSize: 10,
            textAlign: 'center',
            borderRadius: '4px'
          }}>
            Sin<br/>imagen
          </div>
        );
      },
    },
    {
      title: 'Código',
      dataIndex: 'codigoVehiculo',
      key: 'codigo',
      width: 120,
      ellipsis: true,
      render: (text) => <span style={{ whiteSpace: 'nowrap' }}>{text || '-'}</span>,
    },
    {
      title: 'Vehículo',
      key: 'vehiculo',
      width: 200,
      render: (_, record) => {
        const marca = record.marca || '';
        const modelo = record.modelo || '';
        const generacionStr = typeof record.generacion === 'object' ? record.generacion?.nombre : (record.generacion || '');
        
        return (
          <span style={{ fontWeight: 500 }}>
            {marca} {modelo} {generacionStr ? `- ${generacionStr}` : ''}
            {!marca && !modelo && !generacionStr && '-'}
          </span>
        );
      },
    },
    {
      title: 'Año',
      dataIndex: 'anio',
      key: 'anio',
      width: 100,
      align: 'center',
      render: (text) => text || '-',
    },
    {
      title: 'Precio',
      key: 'precio',
      width: 150,
      align: 'right',
      render: (_, record) => (
        <div>
          <div>Compra: {record.precioCompra ? formatCurrency(record.precioCompra) : '-'}</div>
          {record.precioVenta && <div>Venta: {formatCurrency(record.precioVenta)}</div>}
        </div>
      ),
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      key: 'estado',
      width: 140,
      render: (estado) => (
        <Tag
          color={
            estado === 'DISPONIBLE' ? 'green' :
              estado === 'VENDIDO' ? 'red' :
                estado === 'REPARACION' ? 'orange' :
                  estado === 'DESARMADO' ? 'warning' : 'default'
          }
          style={{
            margin: 0,
            textTransform: 'capitalize',
            whiteSpace: 'nowrap',
            textAlign: 'center',
            minWidth: '100px',
            display: 'inline-flex',
            justifyContent: 'center'
          }}
        >
          {estado?.toLowerCase()?.replace('_', ' ') || '-'}
        </Tag>
      ),
    }
  ];

  if (isError) {
    return (
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Title level={2} style={{ margin: 0 }}>Vehículos</Title>
          <Button
            icon={<ReloadOutlined />}
            onClick={handleRefresh}
            loading={isLoading}
          >
            Reintentar
          </Button>
        </div>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <p>Error al cargar los vehículos</p>
        </div>
      </div>
    );
  }



  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: screens.sm ? '0 16px 40px' : '0 8px 32px' }}>
      {/* ── Header de navegación ─────────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ flex: '1 1 240px' }}>
          <Title level={3} style={{ margin: 0, fontWeight: 600 }}>Gestión de Vehículos</Title>
          <Text type="secondary" style={{ display: 'block' }}>Administra el inventario de vehículos disponibles</Text>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: screens.sm ? 'auto' : '100%', justifyContent: screens.sm ? 'flex-end' : 'stretch' }}>
          <Button
            icon={<CarOutlined />}
            onClick={() => navigate('/vehiculos/jerarquia')}
            size="large"
            style={{ width: screens.sm ? 'auto' : '100%', minWidth: screens.sm ? '180px' : undefined, borderRadius: '6px' }}
          >
            Ver por Generaciones
          </Button>
          {tienePermisoCrear && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/vehiculos/nuevo')}
              size="large"
              className="btn-agregar"
              style={{ width: screens.sm ? 'auto' : '100%', minWidth: screens.sm ? '180px' : undefined, borderRadius: '6px' }}
            >
              Agregar Vehículo
            </Button>
          )}
        </div>
      </div>

      {/* ── Bloque de Filtros colapsable ─────────────── */}
      <Card
        bordered={false}
        style={{ borderRadius: '12px', border: '1px solid #f0f0f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '20px' }}
        bodyStyle={{ padding: screens.sm ? '20px 24px' : '16px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: mostrarFiltros ? '18px' : '0', flexWrap: 'wrap', gap: '12px' }}>
          <Title
            level={5}
            style={{ margin: 0, display: 'flex', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}
            onClick={() => setMostrarFiltros((prev) => !prev)}
          >
            <FilterOutlined style={{ marginRight: '8px', color: '#3b82f6' }} />
            Filtros de Búsqueda
            {mostrarFiltros ? (
              <UpOutlined style={{ marginLeft: '8px', fontSize: '12px', color: '#94a3b8' }} />
            ) : (
              <DownOutlined style={{ marginLeft: '8px', fontSize: '12px', color: '#94a3b8' }} />
            )}
          </Title>
          <Space wrap style={{ width: screens.sm ? 'auto' : '100%', justifyContent: screens.sm ? 'flex-end' : 'flex-start' }}>
            {tieneFiltrosActivos && (
              <Button onClick={limpiarFiltros}>
                Limpiar filtros
              </Button>
            )}
            <Button
              icon={<ReloadOutlined />}
              onClick={handleRefresh}
              loading={isLoading}
            >
              Actualizar
            </Button>
          </Space>
        </div>

        {mostrarFiltros && (
          <Row gutter={[12, 12]} align="middle">
            <Col xs={24} sm={24} md={12} lg={8}>
              <Search
                placeholder="Buscar por código, marca, modelo, notas..."
                allowClear
                enterButton={<SearchOutlined />}
                value={filtros.busqueda}
                onChange={(e) => actualizarFiltro('busqueda', e.target.value)}
                onSearch={(value) => actualizarFiltro('busqueda', value)}
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={24} sm={12} md={6} lg={5}>
              <Select
                placeholder="Seleccione marca"
                style={{ width: '100%' }}
                allowClear
                showSearch
                optionFilterProp="children"
                loading={isLoadingMarcas}
                value={filtros.marcaId}
                onChange={(value) => actualizarFiltro('marcaId', value || null)}
              >
                {marcas.map((marca) => (
                  <Option key={marca.id} value={marca.id}>
                    {marca.nombre}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6} lg={5}>
              <Select
                placeholder={filtros.marcaId ? 'Seleccione modelo' : 'Elija marca primero'}
                style={{ width: '100%' }}
                allowClear
                showSearch
                optionFilterProp="children"
                disabled={!filtros.marcaId}
                loading={isLoadingModelos}
                value={filtros.modeloId}
                onChange={(value) => actualizarFiltro('modeloId', value || null)}
              >
                {modelos.map((modelo) => (
                  <Option key={modelo.id} value={modelo.id}>
                    {modelo.nombre}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={12} sm={12} md={6} lg={3}>
              <Select
                placeholder="Año"
                style={{ width: '100%' }}
                allowClear
                showSearch
                optionFilterProp="children"
                value={filtros.anio}
                onChange={(value) => actualizarFiltro('anio', value || null)}
              >
                {aniosDisponibles.map((anio) => (
                  <Option key={anio} value={anio}>
                    {anio}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={12} sm={12} md={6} lg={3}>
              <Select
                placeholder="Estado"
                style={{ width: '100%' }}
                allowClear
                value={filtros.estado}
                onChange={(value) => actualizarFiltro('estado', value || null)}
              >
                <Option value="DISPONIBLE">Disponible</Option>
                <Option value="VENDIDO">Vendido</Option>
                <Option value="REPARACION">En reparación</Option>
                <Option value="DESARMADO">Desarmado</Option>
              </Select>
            </Col>
            <Col xs={12} sm={8} md={6} lg={4}>
              <Select
                placeholder="Tracción"
                style={{ width: '100%' }}
                allowClear
                value={filtros.traccion}
                onChange={(value) => actualizarFiltro('traccion', value || null)}
              >
                <Option value="4x2">4x2</Option>
                <Option value="4x4">4x4</Option>
              </Select>
            </Col>
            <Col xs={12} sm={8} md={6} lg={4}>
              <Select
                placeholder="Transmisión"
                style={{ width: '100%' }}
                allowClear
                value={filtros.transmision}
                onChange={(value) => actualizarFiltro('transmision', value || null)}
              >
                <Option value="Automatico">Automático</Option>
                <Option value="Manual">Manual</Option>
              </Select>
            </Col>
            <Col xs={24} sm={8} md={6} lg={4}>
              <Select
                placeholder="Combustible"
                style={{ width: '100%' }}
                allowClear
                value={filtros.combustible}
                onChange={(value) => actualizarFiltro('combustible', value || null)}
              >
                <Option value="Gasolina">Gasolina</Option>
                <Option value="Diesel">Diésel</Option>
                <Option value="Eléctrico">Eléctrico</Option>
              </Select>
            </Col>
          </Row>
        )}

        {tieneFiltrosActivos && (
          <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Text type="secondary" style={{ fontSize: 12, marginRight: 4 }}>Filtros activos:</Text>
            {filtros.busqueda && (
              <Tag color="blue" closable onClose={() => actualizarFiltro('busqueda', '')}>
                Búsqueda: &quot;{filtros.busqueda}&quot;
              </Tag>
            )}
            {marcaSeleccionada && (
              <Tag color="geekblue" closable onClose={() => actualizarFiltro('marcaId', null)}>
                Marca: {marcaSeleccionada}
              </Tag>
            )}
            {modeloSeleccionado && (
              <Tag color="cyan" closable onClose={() => actualizarFiltro('modeloId', null)}>
                Modelo: {modeloSeleccionado}
              </Tag>
            )}
            {filtros.anio && (
              <Tag color="gold" closable onClose={() => actualizarFiltro('anio', null)}>
                Año: {filtros.anio}
              </Tag>
            )}
            {filtros.estado && (
              <Tag color="green" closable onClose={() => actualizarFiltro('estado', null)}>
                Estado: {filtros.estado}
              </Tag>
            )}
            {filtros.traccion && (
              <Tag color="purple" closable onClose={() => actualizarFiltro('traccion', null)}>
                Tracción: {filtros.traccion}
              </Tag>
            )}
            {filtros.transmision && (
              <Tag color="magenta" closable onClose={() => actualizarFiltro('transmision', null)}>
                Transmisión: {filtros.transmision}
              </Tag>
            )}
            {filtros.combustible && (
              <Tag color="orange" closable onClose={() => actualizarFiltro('combustible', null)}>
                Combustible: {filtros.combustible}
              </Tag>
            )}
          </div>
        )}
      </Card>

      <Card
        bordered={false}
        style={{ borderRadius: '12px', border: '1px solid #f0f0f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '24px' }}
        bodyStyle={{ padding: screens.sm ? '24px' : '12px' }}
      >
        <div style={{
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          msOverflowStyle: '-ms-autohiding-scrollbar',
          borderRadius: '8px',
          border: '1px solid #f0f0f0'
        }}>
          <Spin spinning={isLoading}>
            <Table
              onRow={(record) => ({
                onClick: () => navigate(`/vehiculos/${record.id}`),
                style: { cursor: 'pointer' }
              })}
              columns={columns}
              dataSource={tableData}
              rowKey="id"
              scroll={{ x: 'max-content' }}
              onChange={(newPagination) => {
                setPagination({
                  current: newPagination.current,
                  pageSize: newPagination.pageSize,
                });
              }}
              pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                showSizeChanger: true,
                showTotal: (total, range) => `Mostrando ${range[0]}-${range[1]} de ${total} vehículos`,
                showQuickJumper: screens.sm,
                total: tableData.length,
                responsive: true,
                size: screens.sm ? 'default' : 'small',
                style: {
                  margin: '16px 16px 0',
                  paddingBottom: '16px'
                }
              }}
              locale={{
                emptyText: null
              }}
              style={{
                minWidth: '800px',
                border: 'none'
              }}
            />
          </Spin>
        </div>
      </Card>
    </div>
  );
};

export default Vehiculos;
