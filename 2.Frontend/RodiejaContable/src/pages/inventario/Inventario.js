import React, { useState, useEffect, useMemo } from 'react';
import {
  Table,
  Card,
  Button,
  Input,
  Select,
  Tag,
  Space,
  Typography,
  Grid,
  Row,
  Col,
  message,
  Spin,
  Image,
  Popconfirm
} from 'antd';
import {
  SearchOutlined,
  PlusOutlined,
  FilterOutlined,
  ReloadOutlined,
  UpOutlined,
  DownOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SyncOutlined,
  EditOutlined,
  DeleteOutlined,
  StarFilled
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import InventarioService from '../../api/inventario';
import { usePartesVehiculo } from '../../hooks/usePartesVehiculo';
import { useMarcas } from '../../hooks/useMarcas';
import { useModelos } from '../../hooks/useModelos';
import { audatexService } from '../../api';
import { useRepuesto } from '../../hooks/useInventario';
import { formatImageUrl } from '../../utils/imageUtils';
import { useAuth } from '../../context/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';

const StockCell = ({ record }) => {
  const { data: repuesto, isLoading } = useRepuesto(record.id);
  
  if (isLoading) {
    return <Spin size="small" />;
  }

  const cantidad = repuesto?.cantidad ?? 0;
  
  return (
    <Tag color={cantidad > 0 ? 'green' : 'red'}>
      {cantidad} {cantidad === 1 ? 'unidad' : 'unidades'}
    </Tag>
  );
};

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const { useBreakpoint } = Grid;

const Inventario = () => {
  const screens = useBreakpoint();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { canCreate, canEdit, canDelete } = usePermissions('inventario_lista');
  const isAdmin = user?.rol === 'ADMIN';
  const tienePermisoCrear = isAdmin || canCreate;
  const tienePermisoEditar = isAdmin || canEdit;
  const tienePermisoEliminar = isAdmin || canDelete;
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [oportunidadesPorRepuesto, setOportunidadesPorRepuesto] = useState({});
  const { data: partesVehiculo = [], isLoading: loadingPartes } = usePartesVehiculo();

  const [mostrarFiltros, setMostrarFiltros] = useState(true);
  const [filtros, setFiltros] = useState({
    busqueda: '',
    estado: null,
    parteVehiculoId: null,
    ubicacion: '',
    marcaId: null,
    modeloId: null,
    anio: null,
  });
  const { data: marcas = [], isLoading: isLoadingMarcas } = useMarcas();
  const { data: modelos = [], isLoading: isLoadingModelos } = useModelos(filtros.marcaId);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
  });

  // Fetch data from API
  const fetchData = async () => {
    try {
      setLoading(true);
      const respData = await InventarioService.getRepuestos();
      const activeData = Array.isArray(respData) ? respData.filter(item => item.activo) : [];
      setData(activeData);
    } catch (error) {
      console.error('Error fetching data:', error);
      message.error('Error al cargar el inventario');
    } finally {
      setLoading(false);
    }
  };

  // Initial data load
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ROD-21: Cargar oportunidades de Audatex por repuesto en batch
  const cargarOportunidadesPorRepuesto = async () => {
    try {
      const response = await audatexService.obtenerOportunidadesBatch();
      setOportunidadesPorRepuesto(response.data?.counts || {});
    } catch (error) {
      console.error('Error cargando oportunidades por repuesto:', error);
    }
  };

  // Cargar oportunidades cuando se cargan los datos
  useEffect(() => {
    if (data.length > 0) {
      cargarOportunidadesPorRepuesto();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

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
    data.forEach((item) => {
      if (marcaSeleccionada && (item.marca || '').toLowerCase() !== marcaSeleccionada.toLowerCase()) return;
      if (modeloSeleccionado && (item.modelo || '').toLowerCase() !== modeloSeleccionado.toLowerCase()) return;
      if (item.anioVehiculo) anios.add(Number(item.anioVehiculo));
    });
    return Array.from(anios).sort((a, b) => b - a);
  }, [data, marcaSeleccionada, modeloSeleccionado]);

  const filteredData = useMemo(() => {
    const busquedaNorm = (filtros.busqueda || '').trim().toLowerCase();
    const ubicacionNorm = (filtros.ubicacion || '').trim().toLowerCase().replace(/\s+/g, '');

    return data.filter((item) => {
      if (filtros.estado && item.estado?.toUpperCase() !== filtros.estado.toUpperCase()) {
        return false;
      }
      if (filtros.parteVehiculoId && item.parteVehiculoId !== parseInt(filtros.parteVehiculoId, 10)) {
        return false;
      }
      if (ubicacionNorm) {
        const itemUb = (item.ubicacion || '').toLowerCase().replace(/\s+/g, '');
        if (!itemUb.includes(ubicacionNorm)) return false;
      }
      if (marcaSeleccionada && (item.marca || '').toLowerCase() !== marcaSeleccionada.toLowerCase()) {
        return false;
      }
      if (modeloSeleccionado && (item.modelo || '').toLowerCase() !== modeloSeleccionado.toLowerCase()) {
        return false;
      }
      if (filtros.anio && Number(item.anioVehiculo) !== Number(filtros.anio)) {
        return false;
      }
      if (busquedaNorm) {
        const campos = [
          item.codigo,
          item.descripcion,
          item.marca,
          item.modelo,
          item.anioVehiculo,
          item.parteVehiculo,
          item.vehiculoCodigo,
          item.ubicacion,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!campos.includes(busquedaNorm)) return false;
      }
      return true;
    });
  }, [data, filtros, marcaSeleccionada, modeloSeleccionado]);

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
      estado: null,
      parteVehiculoId: null,
      ubicacion: '',
      marcaId: null,
      modeloId: null,
      anio: null,
    });
    setPagination((prev) => ({ ...prev, current: 1 }));
  };

  const tieneFiltrosActivos = Boolean(
    filtros.busqueda ||
    filtros.estado ||
    filtros.parteVehiculoId ||
    filtros.ubicacion ||
    filtros.marcaId ||
    filtros.modeloId ||
    filtros.anio
  );

  // Handle table change (pagination, filters, sorter)
  const handleTableChange = (newPagination) => {
    setPagination({
      current: newPagination.current,
      pageSize: newPagination.pageSize,
    });
  };

  // Handle delete
  const handleDelete = async (id) => {
    try {
      await InventarioService.eliminarRepuesto(id);
      message.success('Repuesto eliminado correctamente');
      fetchData(); // Refresh data
    } catch (error) {
      console.error('Error deleting item:', error);
      message.error('Error al eliminar el repuesto');
    }
  };

  // Table columns
  const columns = [
    {
      title: 'Imagen',
      dataIndex: 'imagenUrl',
      key: 'imagen',
      width: 100,
      render: (imagenUrl) => (
        imagenUrl ? (
          <Image
            width={50}
            height={50}
            src={formatImageUrl(imagenUrl)}
            alt="Imagen del repuesto"
            style={{ objectFit: 'cover' }}
            fallback="https://via.placeholder.com/50?text=Sin+imagen"
          />
        ) : (
          <div style={{
            width: 50,
            height: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f0f0f0',
            color: '#999',
            fontSize: 10,
            textAlign: 'center',
            padding: 5
          }}>
            Sin imagen
          </div>
        )
      ),
    },
    {
      title: 'Código',
      dataIndex: 'codigo',
      key: 'codigo',
      sorter: true,
      fixed: 'left',
      width: 150,
    },
    {
      title: 'Descripción',
      dataIndex: 'descripcion',
      key: 'descripcion',
      width: 250,
    },
    {
      title: 'Vehículo',
      key: 'vehiculo',
      width: 200,
      render: (_, record) => {
        const texto = [record.marca, record.modelo, record.anioVehiculo].filter(Boolean).join(' ');
        return texto || '-';
      },
    },
    {
      title: 'Parte',
      dataIndex: 'parteVehiculo',
      key: 'parteVehiculo',
      width: 180,
      render: (parte) => {
        const partes = {
          'MOTOR': 'Motor',
          'CAJA_DE_CAMBIO': 'Caja de Cambio',
          'COMPUTADORA': 'Computadora',
          'SISTEMA_DE_FRENOS': 'Frenos',
          'SUSPENSION_Y_AMORTIGUAMIENTO': 'Suspensión',
          'SISTEMA_ELECTRICO': 'Eléctrico',
          'CARROCERIA': 'Carrocería',
          'AROS_Y_LLANTAS': 'Llantas',
          'SISTEMA_DE_DIRECCION': 'Dirección',
          'EJES_Y_DIFERENCIA': 'Ejes',
          'AIRBAGS_O_BOLSAS_DE_AIRE': 'Airbags',
          'EMBRAGUE': 'Embrague',
          'TURBO': 'Turbo',
          'BATERIA': 'Batería',
          'ALTERNADOR': 'Alternador',
          'FUSIBLES': 'Fusibles',
          'TANQUE_DE_GASOLINA': 'Tanque de Gasolina'
        };
        return partes[parte] || parte;
      },
      filters: [
        { text: 'Motor', value: 'MOTOR' },
        { text: 'Caja de Cambio', value: 'CAJA_DE_CAMBIO' },
        { text: 'Computadora', value: 'COMPUTADORA' },
        { text: 'Frenos', value: 'SISTEMA_DE_FRENOS' },
        { text: 'Suspensión', value: 'SUSPENSION_Y_AMORTIGUAMIENTO' },
        { text: 'Eléctrico', value: 'SISTEMA_ELECTRICO' },
        { text: 'Carrocería', value: 'CARROCERIA' },
        { text: 'Llantas', value: 'AROS_Y_LLANTAS' },
      ],
      onFilter: (value, record) => record.parteVehiculo === value,
    },
    {
      title: 'Ubicación',
      dataIndex: 'ubicacion',
      key: 'ubicacion',
      width: 200,
    },
    {
      title: 'Stock',
      dataIndex: 'cantidad',
      key: 'cantidad',
      sorter: (a, b) => a.cantidad - b.cantidad,
      width: 120,
      render: (_, record) => <StockCell record={record} />,
    },
    {
      title: 'Precio Venta',
      dataIndex: 'precioVentaFormatted',
      key: 'precioVenta',
      sorter: (a, b) => a.precioVenta - b.precioVenta,
      width: 150,
    },
    {
      title: 'Estado',
      dataIndex: 'estado',
      key: 'estado',
      width: 150,
      filters: [
        { text: 'En Stock', value: 'STOCK' },
        { text: 'En Proceso', value: 'PROCESO' },
        { text: 'Vendido', value: 'VENDIDO' },
        { text: 'Agotado', value: 'AGOTADO' },
        { text: 'Dañado', value: 'DAÑADO' },
        { text: 'Uso Interno', value: 'USADO_INTERNO' },
      ],
      onFilter: (value, record) => record.estado === value,
      render: (estado) => {
        const estados = {
          'STOCK': { color: 'success', icon: <CheckCircleOutlined />, label: 'En Stock' },
          'PROCESO': { color: 'processing', icon: <SyncOutlined spin />, label: 'En Proceso' },
          'VENDIDO': { color: 'default', icon: <CheckCircleOutlined />, label: 'Vendido' },
          'AGOTADO': { color: 'error', icon: <CloseCircleOutlined />, label: 'Agotado' },
          'DAÑADO': { color: 'warning', icon: <CloseCircleOutlined />, label: 'Dañado' },
          'USADO_INTERNO': { color: 'purple', icon: <CheckCircleOutlined />, label: 'Uso Interno' },
        };

        const estadoInfo = estados[estado] || { color: 'default', icon: null, label: estado };

        return (
          <Tag icon={estadoInfo.icon} color={estadoInfo.color}>
            {estadoInfo.label}
          </Tag>
        );
      },
    },
    {
      title: 'Oportunidades InPart',
      key: 'oportunidadesInPart',
      width: 150,
      filters: [
        { text: 'Con oportunidades', value: true },
        { text: 'Sin oportunidades', value: false },
      ],
      onFilter: (value, record) => {
        const oportunidades = oportunidadesPorRepuesto[record.id] || 0;
        return value ? oportunidades > 0 : oportunidades === 0;
      },
      render: (_, record) => {
        const oportunidades = oportunidadesPorRepuesto[record.id] || 0;
        if (oportunidades > 0) {
          let color = 'cyan';
          if (oportunidades >= 7) { color = 'red'; }
          else if (oportunidades >= 4) { color = 'gold'; }
          return (
            <Tag 
              color={color} 
              style={{ cursor: 'pointer', fontWeight: color === 'red' ? 700 : 600, padding: '2px 8px', fontSize: '13px', borderRadius: '12px' }}
              onClick={() => navigate(`/inventario/${record.id}?tab=oportunidades`)}
            >
              <StarFilled style={{ marginRight: 4 }} />
              {oportunidades} {oportunidades === 1 ? 'Op.' : 'Ops.'}
            </Tag>
          );
        }
        return <span style={{ color: '#ccc' }}>0</span>;
      },
    },
    {
      title: 'Acciones',
      key: 'acciones',
      fixed: screens.md ? false : 'right',
      width: 120,
      render: (_, record) => (
        <Space size="middle">
          {tienePermisoEditar && (
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={(e) => { e.stopPropagation(); navigate(`/inventario/editar/${record.id}`); }}
            />
          )}
          {tienePermisoEliminar && (
            <Popconfirm
              title="¿Eliminar permanentemente?"
              description="Si tiene transacciones asociadas, la eliminación fallará."
              onConfirm={(e) => { e.stopPropagation(); handleDelete(record.id); }}
              onCancel={(e) => e.stopPropagation()}
              okText="Sí, eliminar"
              cancelText="Cancelar"
              okButtonProps={{ danger: true }}
            >
              <div onClick={(e) => e.stopPropagation()}>
                <Button
                  type="text"
                  danger
                  icon={<DeleteOutlined />}
                />
              </div>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: screens.sm ? '0 0 40px' : '0 4px 32px' }}>
      {/* ── Header de navegación ─────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ flex: '1 1 240px' }}>
          <Title level={3} style={{ margin: 0, fontWeight: 600 }}>Gestión de Inventario</Title>
          <Text type="secondary">Administra los repuestos disponibles, en reparación o agotados.</Text>
        </div>
        {tienePermisoCrear && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate('/inventario/nuevo')}
            size="large"
            className="btn-agregar"
            style={{ width: screens.sm ? 'auto' : '100%', minWidth: screens.sm ? '180px' : undefined, borderRadius: '6px' }}
          >
            Nuevo Repuesto
          </Button>
        )}
      </div>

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
              onClick={fetchData}
              loading={loading}
            >
              Actualizar
            </Button>
          </Space>
        </div>

        {mostrarFiltros && (
          <Row gutter={[12, 12]} align="middle">
            <Col xs={24} sm={24} md={12} lg={8}>
              <Search
                placeholder="Buscar por código, descripción..."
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
                style={{ width: '100%' }}
                placeholder="Seleccione marca"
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
                style={{ width: '100%' }}
                placeholder={filtros.marcaId ? 'Seleccione modelo' : 'Elija marca primero'}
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
                style={{ width: '100%' }}
                placeholder="Año"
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
                style={{ width: '100%' }}
                placeholder="Estado"
                allowClear
                value={filtros.estado}
                onChange={(value) => actualizarFiltro('estado', value || null)}
              >
                <Option value="STOCK">En Stock</Option>
                <Option value="PROCESO">En Proceso</Option>
                <Option value="VENDIDO">Vendido</Option>
                <Option value="AGOTADO">Agotado</Option>
                <Option value="DAÑADO">Dañado</Option>
                <Option value="USADO_INTERNO">Uso Interno</Option>
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6} lg={6}>
              <Select
                style={{ width: '100%' }}
                placeholder="Parte del vehículo"
                allowClear
                showSearch
                optionFilterProp="children"
                loading={loadingPartes}
                value={filtros.parteVehiculoId}
                onChange={(value) => actualizarFiltro('parteVehiculoId', value || null)}
              >
                {partesVehiculo.map(parte => (
                  <Option key={parte.id} value={parte.id}>
                    {parte.nombre}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={6} lg={6}>
              <Input
                placeholder="Ubicación (Ej: B1 Z1)"
                allowClear
                prefix={<FilterOutlined style={{ color: '#bfbfbf' }} />}
                value={filtros.ubicacion}
                onChange={(e) => actualizarFiltro('ubicacion', e.target.value)}
              />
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
            {filtros.parteVehiculoId && (
              <Tag color="purple" closable onClose={() => actualizarFiltro('parteVehiculoId', null)}>
                Parte: {partesVehiculo.find(p => p.id === filtros.parteVehiculoId)?.nombre || filtros.parteVehiculoId}
              </Tag>
            )}
            {filtros.ubicacion && (
              <Tag color="orange" closable onClose={() => actualizarFiltro('ubicacion', '')}>
                Ubicación: {filtros.ubicacion}
              </Tag>
            )}
          </div>
        )}
      </Card>

      <Card
        bordered={false}
        style={{ borderRadius: '12px', border: '1px solid #f0f0f0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}
        bodyStyle={{ padding: screens.sm ? '24px' : '12px' }}
      >
        <Spin spinning={loading}>
          <Table 
            scroll={{ x: 'max-content' }}
            onRow={(record) => ({
              onClick: () => navigate(`/inventario/${record.id}`),
              style: { cursor: 'pointer' }
            })}
            columns={columns}
            dataSource={filteredData}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: filteredData.length,
              responsive: true,
              size: screens.sm ? 'default' : 'small',
              showSizeChanger: true,
              showQuickJumper: screens.sm,
              showTotal: (total, range) => `Mostrando ${range[0]}-${range[1]} de ${total} repuestos`,
              pageSizeOptions: ['10', '20', '50', '100'],
            }}
            loading={loading}
            onChange={handleTableChange}
            rowKey="id"
            style={{ marginTop: 8 }}
          />
        </Spin>
      </Card>
    </div>
  );
};

export default Inventario;
