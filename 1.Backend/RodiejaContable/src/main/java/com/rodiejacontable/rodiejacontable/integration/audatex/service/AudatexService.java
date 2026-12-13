package com.rodiejacontable.rodiejacontable.integration.audatex.service;

import com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado;
import com.rodiejacontable.database.jooq.enums.InventarioRepuestosEstado;
import com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos;
import com.rodiejacontable.database.jooq.tables.pojos.Generaciones;
import com.rodiejacontable.database.jooq.tables.pojos.InventarioRepuestos;
import com.rodiejacontable.database.jooq.tables.pojos.Marcas;
import com.rodiejacontable.database.jooq.tables.pojos.Modelos;
import com.rodiejacontable.database.jooq.tables.pojos.Vehiculos;
import com.rodiejacontable.rodiejacontable.integration.audatex.client.AudatexClient;
import com.rodiejacontable.rodiejacontable.repository.AudatexPedidosRepository;
import com.rodiejacontable.rodiejacontable.repository.GeneracionesRepository;
import com.rodiejacontable.rodiejacontable.repository.InventarioRepuestosRepository;
import com.rodiejacontable.rodiejacontable.repository.MarcasRepository;
import com.rodiejacontable.rodiejacontable.repository.ModelosRepository;
import com.rodiejacontable.rodiejacontable.repository.VehiculosRepository;
import com.rodiejacontable.rodiejacontable.repository.AudatexOportunidadesSyncRepository;
import com.rodiejacontable.rodiejacontable.repository.TransaccionesFinancierasRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.rodiejacontable.rodiejacontable.repository.AudatexPedidoItemsRepository;
import com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems;
import java.math.BigDecimal;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;


@Service
public class AudatexService {

    private static final Logger log = LoggerFactory.getLogger(AudatexService.class);

    private final AudatexClient client;
    private final AudatexPedidosRepository audatexPedidosRepository;
    private final AudatexPedidoItemsRepository audatexPedidoItemsRepository;
    private final InventarioRepuestosRepository inventarioRepuestosRepository;
    private final VehiculosRepository vehiculosRepository;
    private final GeneracionesRepository generacionesRepository;
    private final ModelosRepository modelosRepository;
    private final MarcasRepository marcasRepository;
    private final AudatexOportunidadesSyncRepository audatexOportunidadesSyncRepository;
    private final TransaccionesFinancierasRepository transaccionesFinancierasRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final java.util.concurrent.atomic.AtomicBoolean syncIncrementalEnCurso = new java.util.concurrent.atomic.AtomicBoolean(
            false);

    private static final int SYNC_INCREMENTAL_DIAS = 30;

    @Autowired
    @Lazy
    private AudatexService self;

    public AudatexService(
            AudatexClient client,
            AudatexPedidosRepository audatexPedidosRepository,
            AudatexPedidoItemsRepository audatexPedidoItemsRepository,
            InventarioRepuestosRepository inventarioRepuestosRepository,
            VehiculosRepository vehiculosRepository,
            GeneracionesRepository generacionesRepository,
            ModelosRepository modelosRepository,
            MarcasRepository marcasRepository,
            AudatexOportunidadesSyncRepository audatexOportunidadesSyncRepository,
            TransaccionesFinancierasRepository transaccionesFinancierasRepository) {
        this.client = client;
        this.audatexPedidosRepository = audatexPedidosRepository;
        this.audatexPedidoItemsRepository = audatexPedidoItemsRepository;
        this.inventarioRepuestosRepository = inventarioRepuestosRepository;
        this.vehiculosRepository = vehiculosRepository;
        this.generacionesRepository = generacionesRepository;
        this.modelosRepository = modelosRepository;
        this.marcasRepository = marcasRepository;
        this.audatexOportunidadesSyncRepository = audatexOportunidadesSyncRepository;
        this.transaccionesFinancierasRepository = transaccionesFinancierasRepository;
    }

    /**
     * @deprecated Usar getOportunidadesFromDb y la tabla materializada en BD.
     */
    @Deprecated
    @Cacheable(value = "audatexOportunidades", key = "'todas'")
    public List<Map<String, Object>> obtenerTodasOportunidades() throws IOException {
        log.info("[AudatexService] Cache MISS — fetching desde portal");
        return client.buscarTodasOportunidades();
    }

    /**
     * @deprecated Usar getOportunidadesFromDb y la tabla materializada en BD.
     */
    @Deprecated
    @Cacheable(value = "audatexOportunidades", key = "(#desde != null ? #desde : '') + '_' + (#hasta != null ? #hasta : '')")
    public List<Map<String, Object>> obtenerTodasOportunidades(String desde, String hasta) throws IOException {
        log.info("[AudatexService] Cache MISS — fetching desde portal para desde={}, hasta={}", desde, hasta);
        return client.buscarTodasOportunidades(desde, hasta);
    }

    public List<Map<String, Object>> buscarConFiltros(
            String armadora,
            String aseguradora,
            String desde,
            String hasta,
            Integer minPendientes) {

        List<Map<String, Object>> todas = getOportunidadesFromDb(armadora, aseguradora, desde, hasta, minPendientes);

        log.info(
                "[AudatexService] buscarConFiltros - filtro armadora={}, aseguradora={}, desde={}, hasta={}, minPendientes={}",
                armadora, aseguradora, desde, hasta, minPendientes);
        log.info("[AudatexService] buscarConFiltros - total desde BD: {}", todas.size());
        return todas;
    }

    /**
     * Versión SSE: emite cada oportunidad individualmente conforme se scrapea el
     * portal.
     * El caller (controller) retorna el SseEmitter antes de que arranque este hilo.
     * Cuando finaliza emite el evento "done" con el total y completa el emitter.
     */
    public void streamOportunidades(
            String armadora, String aseguradora,
            String desde, String hasta,
            Integer minPendientes,
            SseEmitter emitter) {

        java.time.LocalDate desdeDate = parseFilterDate(desde);
        java.time.LocalDate hastaDate = parseFilterDate(hasta);

        // Flag que el loop de scraping consulta antes de cada página.
        // Se activa cuando el cliente cierra la conexión
        // (onCompletion/onTimeout/onError).
        AtomicBoolean cancelled = new AtomicBoolean(false);
        emitter.onCompletion(() -> {
            if (cancelled.compareAndSet(false, true))
                log.info("[AudatexService][Stream] Emitter completado — loop de scraping se detendrá");
        });
        emitter.onTimeout(() -> {
            if (cancelled.compareAndSet(false, true))
                log.warn("[AudatexService][Stream] Emitter timeout — loop de scraping se detendrá");
        });
        emitter.onError(ex -> {
            if (cancelled.compareAndSet(false, true))
                log.warn("[AudatexService][Stream] Emitter error ({}) — loop de scraping se detendrá", ex.getMessage());
        });

        new Thread(() -> {
            AtomicInteger totalEnviado = new AtomicInteger(0);
            Set<String> cotizacionIdsVistos = new HashSet<>();
            try {
                client.buscarTodasOportunidadesStreaming(desde, hasta, pagina -> {
                    // Si el cliente cerró la conexión, lanzar para cortar el loop de paginación
                    if (cancelled.get()) {
                        throw new RuntimeException("cliente desconectado");
                    }

                    List<Map<String, Object>> filtrada = pagina.stream()
                            .filter(o -> filtroTexto(armadora, texto(o, "armadora")))
                            .filter(o -> filtroTexto(aseguradora, texto(o, "aseguradora")))
                            .filter(o -> minPendientes == null || pendientes(o) >= minPendientes)
                            .filter(o -> {
                                if (desdeDate == null)
                                    return true;
                                java.time.LocalDate fecha = parsePortalDate(texto(o, "fechaCotizacion"));
                                return fecha != null && !fecha.isBefore(desdeDate);
                            })
                            .filter(o -> {
                                if (hastaDate == null)
                                    return true;
                                java.time.LocalDate fecha = parsePortalDate(texto(o, "fechaCotizacion"));
                                return fecha != null && !fecha.isAfter(hastaDate);
                            })
                            .filter(o -> {
                                String id = texto(o, "cotizacionId");
                                return id != null && cotizacionIdsVistos.add(id);
                            })
                            .collect(Collectors.toList());

                    for (Map<String, Object> oportunidad : filtrada) {
                        if (cancelled.get()) {
                            throw new RuntimeException("cliente desconectado");
                        }
                        try {
                            // Obtener repuestos inline antes de emitir
                            String wan = texto(oportunidad, "wan");
                            if (wan != null && !wan.isEmpty()) {
                                java.util.Map<String, Object> detalles = client.obtenerDetallesDeCotizacion(wan);
                                java.util.List<java.util.Map<String, String>> repuestos = (java.util.List<java.util.Map<String, String>>) detalles
                                        .get("repuestos");
                                oportunidad.put("repuestos", repuestos);
                                oportunidad.put("datosCotizacion", detalles.get("datosCotizacion"));

                                if (detalles.get("datosCotizacion") instanceof java.util.Map) {
                                    java.util.Map<String, String> dt = (java.util.Map<String, String>) detalles
                                            .get("datosCotizacion");
                                    if (dt.containsKey("Marca"))
                                        oportunidad.put("marca", dt.get("Marca"));
                                    if (dt.containsKey("Modelo") && !dt.get("Modelo").trim().isEmpty()) {
                                        oportunidad.put("modelo", dt.get("Modelo"));
                                    } else if (dt.containsKey("Descripción") && !dt.get("Descripción").trim().isEmpty()) {
                                        oportunidad.put("modelo", dt.get("Descripción"));
                                    }
                                    
                                    if (dt.containsKey("Año Modelo"))
                                        oportunidad.put("anio", dt.get("Año Modelo"));
                                    if (dt.containsKey("Matricula"))
                                        oportunidad.put("matricula", dt.get("Matricula"));
                                    if (dt.containsKey("Chasis"))
                                        oportunidad.put("chasis", dt.get("Chasis"));
                                }

                                // Guardar en BD al instante
                                String modeloStr = oportunidad.get("modelo") != null
                                        ? oportunidad.get("modelo").toString()
                                        : null;
                                String anioStr = oportunidad.get("anio") != null ? oportunidad.get("anio").toString()
                                        : null;
                                String repJson = null;
                                try {
                                    repJson = objectMapper.writeValueAsString(detalles);
                                } catch (Exception ignored) {
                                }
                                upsertOportunidad(oportunidad, modeloStr, anioStr, repJson);

                                log.debug("[AudatexService][Stream] WAN {} → {} repuesto(s)", wan, repuestos.size());
                            } else {
                                oportunidad.put("repuestos", java.util.List.of());
                            }

                            emitter.send(SseEmitter.event()
                                    .name("oportunidad")
                                    .data(objectMapper.writeValueAsString(oportunidad)));
                            int total = totalEnviado.incrementAndGet();
                            if (total % 10 == 0) {
                                log.info("[AudatexService][Stream] {} oportunidades emitidas", total);
                            }
                        } catch (Exception ex) {
                            cancelled.set(true);
                            throw new RuntimeException("error enviando SSE: " + ex.getMessage(), ex);
                        }
                    }
                });

                if (!cancelled.get()) {
                    emitter.send(SseEmitter.event()
                            .name("done")
                            .data("{\"total\":" + totalEnviado.get() + "}"));
                    emitter.complete();
                    log.info("[AudatexService][Stream] Completado. Total emitido: {}", totalEnviado.get());
                }

            } catch (RuntimeException e) {
                if (cancelled.get()) {
                    log.info(
                            "[AudatexService][Stream] Stream cancelado (cliente desconectado). Filas antes de cancelar: {}",
                            totalEnviado.get());
                } else {
                    log.error("[AudatexService][Stream] Error durante streaming: {}", e.getMessage(), e);
                    try {
                        emitter.send(SseEmitter.event()
                                .name("error")
                                .data("{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}"));
                    } catch (Exception ignored) {
                    }
                    emitter.completeWithError(e);
                }
            } catch (Exception e) {
                log.error("[AudatexService][Stream] Error durante streaming: {}", e.getMessage(), e);
                try {
                    emitter.send(SseEmitter.event()
                            .name("error")
                            .data("{\"error\":\"" + e.getMessage().replace("\"", "'") + "\"}"));
                } catch (Exception ignored) {
                }
                emitter.completeWithError(e);
            }
        }, "audatex-stream").start();
    }

    public Map<String, Object> obtenerOportunidadesPorRepuesto(Integer repuestoId) throws IOException {
        InventarioRepuestos repuesto = inventarioRepuestosRepository.findById(repuestoId).orElse(null);
        if (repuesto == null) {
            return Map.of("notFound", true);
        }

        Integer vehiculoOrigenId = repuesto.getVehiculoOrigenId();
        Integer generacionId = null;
        String marcaStr = null;
        String modeloStr = null;
        Integer anioExacto = null;
        Integer anioInicio = null;
        Integer anioFin = null;
        String codigoVehiculoStr = "Genérico";

        if (vehiculoOrigenId != null) {
            Vehiculos vehiculo = vehiculosRepository.findById(vehiculoOrigenId).orElse(null);
            if (vehiculo != null) {
                generacionId = vehiculo.getGeneracionId();
                codigoVehiculoStr = vehiculo.getCodigoVehiculo();
                anioExacto = vehiculo.getAnio();
            }
        } else {
            // Es repuesto genérico, obtener generación de la transacción original
            Integer genId = transaccionesFinancierasRepository.findGeneracionIdByRepuestoId(repuestoId);
            if (genId != null) {
                generacionId = genId;
            }
        }

        if (generacionId == null) {
            return Map.of(
                    "total", 0,
                    "oportunidades", List.of(),
                    "mensaje", "Repuesto sin vehículo origen ni generación asignada");
        }

        Generaciones generacion = generacionesRepository.findById(generacionId).orElse(null);
        Modelos modelo = generacion != null ? modelosRepository.findById(generacion.getModeloId()).orElse(null) : null;
        Marcas marca = modelo != null ? marcasRepository.findById(modelo.getMarcaId()).orElse(null) : null;

        if (marca != null)
            marcaStr = marca.getNombre();
        if (modelo != null)
            modeloStr = modelo.getNombre();
        if (generacion != null && vehiculoOrigenId == null) {
            // Solo usar rango si es genérico
            anioInicio = (int) generacion.getAnioInicio();
            anioFin = (int) generacion.getAnioFin();
        }

        final String fMarca = marcaStr;
        final String fModelo = modeloStr;
        final Integer fAnioExacto = anioExacto;
        final Integer fInicio = anioInicio;
        final Integer fFin = anioFin;
        final boolean esGenerico = (vehiculoOrigenId == null);

        List<Map<String, Object>> todas = self.getOportunidadesFromDb();
        List<Map<String, Object>> resultado = todas.stream()
                .filter(this::esOportunidadAbiertaOPendiente)
                .filter(o -> {
                    if (esGenerico) {
                        return coincideVehiculoRango(o, fMarca, fModelo, fInicio, fFin);
                    } else {
                        return coincideVehiculo(o, fMarca, fModelo, fAnioExacto);
                    }
                })
                .collect(Collectors.toList());

        return Map.of(
                "total", resultado.size(),
                "oportunidades", resultado,
                "vehiculoOrigen", Map.of(
                        "id", vehiculoOrigenId != null ? vehiculoOrigenId : 0,
                        "codigo", codigoVehiculoStr,
                        "armadoraInferida",
                        (marcaStr != null ? marcaStr : "") + " " + (modeloStr != null ? modeloStr : "")));
    }

    /**
     * En inventario/repuestos solo interesan oportunidades no cerradas o con ítems pendientes.
     */
    private boolean esOportunidadAbiertaOPendiente(Map<String, Object> o) {
        if (o == null) {
            return false;
        }
        String estado = o.get("estado") != null ? o.get("estado").toString().trim() : "";
        if (!"CERRADA".equalsIgnoreCase(estado)) {
            return true;
        }
        Object pendientes = o.get("pendientes");
        return pendientes instanceof Number && ((Number) pendientes).intValue() > 0;
    }

    public Map<Integer, Long> obtenerOportunidadesBatch() throws IOException {
        List<Map<String, Object>> todasOportunidades = self.getOportunidadesFromDb().stream()
                .filter(this::esOportunidadAbiertaOPendiente)
                .collect(Collectors.toList());
        if (todasOportunidades.isEmpty()) {
            return Map.of();
        }

        Map<Integer, Long> counts = new HashMap<>();

        // 1. Repuestos CON vehículo origen (año exacto)
        var repuestosConVehiculo = inventarioRepuestosRepository.getRepuestosConVehiculoOrigen();

        for (var r : repuestosConVehiculo) {
            Integer id = (Integer) r.get("id");
            String marca = (String) r.get("marca_nombre");
            String modelo = (String) r.get("modelo_nombre");
            Integer anioExacto = (Integer) r.get("anio_exacto");

            long count = todasOportunidades.stream()
                    .filter(o -> coincideVehiculo(o, marca, modelo, anioExacto))
                    .count();

            if (count > 0) {
                counts.put(id, count);
            }
        }

        // 2. Repuestos SIN vehículo origen (rango de generación)
        var repuestosGenericos = inventarioRepuestosRepository.getRepuestosGenericos();

        for (var r : repuestosGenericos) {
            Integer id = (Integer) r.get("id");
            String marca = (String) r.get("marca_nombre");
            String modelo = (String) r.get("modelo_nombre");
            Number anioInNum = (Number) r.get("anio_inicio");
            Short anioIn = anioInNum != null ? anioInNum.shortValue() : null;
            Number anioFiNum = (Number) r.get("anio_fin");
            Short anioFi = anioFiNum != null ? anioFiNum.shortValue() : null;

            Integer aIn = anioIn != null ? (int) anioIn : null;
            Integer aFi = anioFi != null ? (int) anioFi : null;

            long count = todasOportunidades.stream()
                    .filter(o -> coincideVehiculoRango(o, marca, modelo, aIn, aFi))
                    .count();

            if (count > 0) {
                counts.put(id, count);
            }
        }

        return counts;
    }

    public Map<String, Object> obtenerDetalleOportunidad(String wan) throws IOException {
        return client.obtenerDetalleCotizacion(wan);
    }

    public List<AudatexPedidos> obtenerPedidos() {
        return audatexPedidosRepository.findAll();
    }

    @CacheEvict(value = "audatexOportunidades", allEntries = true)
    public void invalidarCache() {
        log.info("[AudatexService] Caché de oportunidades invalidado manualmente");
    }

    public AudatexPedidos registrarPedido(Map<String, Object> payload) throws IOException {
        log.info("[AudatexService] Registrando pedido {}", payload.get("numeroPedido"));
        
        AudatexPedidos pedido = new AudatexPedidos();
        pedido.setCotizacionId((String) payload.get("cotizacionId"));
        pedido.setAseguradora((String) payload.get("aseguradora"));
        pedido.setVehiculo((String) payload.get("vehiculo"));
        pedido.setSiniestro((String) payload.get("siniestro"));
        
        // Handle BigDecimal/Integer/Double for totalPedido
        if (payload.get("totalPedido") != null) {
            pedido.setTotalPedido(new BigDecimal(payload.get("totalPedido").toString()));
        }
        
        // Convert to JOOQ enum using lookupLiteral
        String estadoStr = (String) payload.getOrDefault("estado", "Aguardando Confirmación");
        if (estadoStr.equals("COTIZADO")) estadoStr = "Aguardando Confirmación";
        try {
            pedido.setEstado(AudatexPedidosEstado.lookupLiteral(estadoStr));
        } catch(Exception e) {
            pedido.setEstado(AudatexPedidosEstado.Aguardando_Confirmación);
        }
        
        pedido.setNotas((String) payload.get("notas"));

        AudatexPedidos guardado = audatexPedidosRepository.save(pedido);

        // Asignar empleado y comisiones via JDBC sin alterar estado del pedido
        Object empIdObj = payload.get("usuarioId") != null ? payload.get("usuarioId") : payload.get("empleadoId");
        if (empIdObj != null && guardado != null && guardado.getId() != null) {
            try {
                Integer empId = ((Number) empIdObj).intValue();
                Integer pct = payload.get("porcentajeComision") != null
                        ? ((Number) payload.get("porcentajeComision")).intValue()
                        : 3;
                audatexPedidosRepository.asignarEmpleado(guardado.getId(), empId, pct);
            } catch (Exception ex) {
                log.warn("[AudatexService] No se pudo asignar empleado/usuario al pedido {}: {}", guardado.getId(), ex.getMessage());
            }
        }
        
        if (payload.containsKey("items")) {
            List<Map<String, Object>> itemsMap = (List<Map<String, Object>>) payload.get("items");
            List<AudatexPedidoItems> itemsToSave = itemsMap.stream().map(im -> {
                AudatexPedidoItems item = new AudatexPedidoItems();
                item.setPedidoId(guardado.getId());
                item.setRepuestoId((Integer) im.get("repuestoId"));
                item.setPrecioOfrecido(new BigDecimal(im.get("precioOfrecido").toString()));
                item.setCantidad((Integer) im.getOrDefault("cantidad", 1));
                if (im.get("descripcion") != null) item.setDescripcion((String) im.get("descripcion"));
                if (im.get("tipoPieza") != null) item.setTipoPieza((String) im.get("tipoPieza"));
                if (im.get("diasEntrega") != null) item.setDiasEntrega(Integer.parseInt(im.get("diasEntrega").toString()));
                return item;
            }).collect(Collectors.toList());
            
            audatexPedidoItemsRepository.saveAll(itemsToSave);
            
            // Enviar a Audatex
            boolean exitoEnvio = client.enviarCotizacion(pedido.getCotizacionId(), itemsMap);
            if (!exitoEnvio) {
                log.warn("[AudatexService] El envío a Audatex falló o no se pudo verificar para la cotización {}", pedido.getCotizacionId());
            }
        }

        return guardado;
    }

    public List<Map<String, Object>> obtenerPedidosConItems() {
        List<Map<String, Object>> rows = audatexPedidosRepository.findAllWithEmpleado();
        List<Map<String, Object>> resultado = new java.util.ArrayList<>();
        
        for (Map<String, Object> row : rows) {
            Map<String, Object> map = new HashMap<>();
            Integer pedidoId = ((Number) row.get("id")).intValue();
            map.put("id", pedidoId);
            map.put("numeroPedido", row.get("numero_pedido"));
            map.put("cotizacionId", row.get("cotizacion_id"));
            map.put("siniestro", row.get("siniestro"));
            map.put("aseguradora", row.get("aseguradora"));
            map.put("vehiculo", row.get("vehiculo"));
            map.put("totalPedido", row.get("total_pedido"));
            map.put("estado", row.get("estado") != null ? row.get("estado").toString() : "");
            map.put("notas", row.get("notas"));
            map.put("fechaCreacion", row.get("fecha_creacion"));
            Object uid = row.get("user_id") != null ? row.get("user_id") : row.get("empleado_id");
            map.put("userId", uid);
            map.put("usuarioId", uid);
            map.put("empleadoId", uid);
            map.put("usuarioNombre", row.get("usuario_nombre") != null ? row.get("usuario_nombre") : row.get("empleado_nombre"));
            map.put("empleadoNombre", row.get("empleado_nombre") != null ? row.get("empleado_nombre") : row.get("usuario_nombre"));
            map.put("porcentajeComision", row.get("porcentaje_comision"));
            map.put("comisionCalculada", row.get("comision_calculada"));
            map.put("transaccionId", row.get("transaccion_id"));

            boolean comisionPagada = false;
            Object comPagObj = row.get("comision_pagada");
            if (comPagObj instanceof Boolean) {
                comisionPagada = (Boolean) comPagObj;
            } else if (comPagObj instanceof Number) {
                comisionPagada = ((Number) comPagObj).intValue() == 1;
            } else if (comPagObj != null) {
                String strVal = comPagObj.toString().trim();
                comisionPagada = "1".equals(strVal) || "true".equalsIgnoreCase(strVal);
            }
            map.put("comisionPagada", comisionPagada);
            map.put("fechaPagoComision", row.get("fecha_pago_comision") != null ? row.get("fecha_pago_comision").toString() : null);
            map.put("referenciaPagoComision", row.get("referencia_pago_comision") != null ? row.get("referencia_pago_comision").toString() : null);
            map.put("notasPagoComision", row.get("notas_pago_comision") != null ? row.get("notas_pago_comision").toString() : null);
            
            Object detalleJsonObj = row.get("detalle_json");
            if (detalleJsonObj != null) {
                try {
                    Map<String, Object> jsonMap = objectMapper.readValue(detalleJsonObj.toString(), new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {});
                    if (jsonMap.containsKey("fecha")) {
                        map.put("fecha", jsonMap.get("fecha"));
                    }
                    if (jsonMap.containsKey("armadora")) {
                        map.put("armadora", jsonMap.get("armadora"));
                    }
                    if (jsonMap.containsKey("matricula")) {
                        map.put("matricula", jsonMap.get("matricula"));
                    }
                    if (jsonMap.containsKey("datosCotizacion")) {
                        map.put("datosCotizacion", jsonMap.get("datosCotizacion"));
                    }
                } catch (Exception e) {
                    log.warn("Error parseando detalleJson del pedido {}: {}", pedidoId, e.getMessage());
                }
            }
            
            List<AudatexPedidoItems> items = audatexPedidoItemsRepository.findByPedidoId(pedidoId);
            map.put("items", items);
            
            resultado.add(map);
        }
        return resultado;
    }

    public AudatexPedidos facturarPedido(Integer pedidoId) throws IOException {
        return facturarPedido(pedidoId, null, null);
    }

    public AudatexPedidos facturarPedido(Integer pedidoId, Integer empleadoId, Integer porcentajeComision) throws IOException {
        log.info("[AudatexService] Facturando (Entregado) pedido {}, empleado {}, comision {}%", pedidoId, empleadoId, porcentajeComision);
        audatexPedidosRepository.updateEstadoYEmpleado(pedidoId, AudatexPedidosEstado.Entregado, empleadoId, porcentajeComision);
        return audatexPedidosRepository.findById(pedidoId).orElse(null);
    }

    public void asignarEmpleado(Integer pedidoId, Integer empleadoId, Integer porcentajeComision) {
        log.info("[AudatexService] Asignando empleado {} al pedido {} con comision {}% sin cambiar estado", empleadoId, pedidoId, porcentajeComision);
        audatexPedidosRepository.asignarEmpleado(pedidoId, empleadoId, porcentajeComision);
    }

    public void marcarComisionPagada(Integer pedidoId, java.time.LocalDate fechaPago, String referencia, String notas) {
        log.info("[AudatexService] Marcando comisión pagada pedido {}, fecha {}, ref {}", pedidoId, fechaPago, referencia);
        audatexPedidosRepository.marcarComisionPagada(pedidoId, fechaPago, referencia, notas);
    }

    public int liquidarComisionesEmpleado(Integer userId, Integer anio, Integer mes, java.time.LocalDate fechaPago, String referencia, String notas) {
        return liquidarComisionesEmpleado(userId, null, anio, mes, fechaPago, referencia, notas);
    }

    public int liquidarComisionesEmpleado(Integer userId, String empleadoNombre, Integer anio, Integer mes, java.time.LocalDate fechaPago, String referencia, String notas) {
        log.info("[AudatexService] Liquidando comisiones empleado {} ({}), periodo {}/{}, ref {}", userId, empleadoNombre, mes, anio, referencia);
        return audatexPedidosRepository.liquidarComisionesEmpleado(userId, empleadoNombre, anio, mes, fechaPago, referencia, notas);
    }

    private boolean coincideVehiculo(Map<String, Object> o, String marca, String modelo, Integer anio) {
        StringBuilder sb = new StringBuilder();
        sb.append(texto(o, "armadora")).append(" ");
        sb.append(texto(o, "modelo")).append(" ");
        sb.append(texto(o, "anio")).append(" ");

        Object datosObj = o.get("datosCotizacion");
        if (datosObj instanceof Map) {
            Map<?, ?> datos = (Map<?, ?>) datosObj;
            sb.append(datos.get("Descripción")).append(" ");
            sb.append(datos.get("Armadora")).append(" ");
            sb.append(datos.get("Año Modelo")).append(" ");
            sb.append(datos.get("Año Fabricación")).append(" ");
        }

        String textoCombinado = normalizarTexto(sb.toString());

        if (marca != null && !marca.trim().isEmpty() && !textoCombinado.contains(normalizarTexto(marca)))
            return false;
        if (modelo != null && !modelo.trim().isEmpty() && !textoCombinado.contains(normalizarTexto(modelo)))
            return false;
        if (anio != null && !textoCombinado.contains(anio.toString()))
            return false;

        return true;
    }

    private boolean coincideVehiculoRango(Map<String, Object> o, String marca, String modelo, Integer anioInicio,
            Integer anioFin) {
        StringBuilder sb = new StringBuilder();
        sb.append(texto(o, "armadora")).append(" ");
        sb.append(texto(o, "modelo")).append(" ");
        sb.append(texto(o, "anio")).append(" ");

        Object datosObj = o.get("datosCotizacion");
        if (datosObj instanceof Map) {
            Map<?, ?> datos = (Map<?, ?>) datosObj;
            sb.append(datos.get("Descripción")).append(" ");
            sb.append(datos.get("Armadora")).append(" ");
            sb.append(datos.get("Año Modelo")).append(" ");
            sb.append(datos.get("Año Fabricación")).append(" ");
        }

        String textoCombinado = normalizarTexto(sb.toString());

        if (marca != null && !marca.trim().isEmpty() && !textoCombinado.contains(normalizarTexto(marca)))
            return false;
        if (modelo != null && !modelo.trim().isEmpty() && !textoCombinado.contains(normalizarTexto(modelo)))
            return false;

        if (anioInicio != null && anioFin != null) {
            boolean coincideAnio = false;
            for (int i = anioInicio; i <= anioFin; i++) {
                if (textoCombinado.contains(String.valueOf(i))) {
                    coincideAnio = true;
                    break;
                }
            }
            if (!coincideAnio)
                return false;
        }

        return true;
    }

    private String normalizarTexto(String texto) {
        if (texto == null)
            return "";
        // Convertir a minúsculas
        String lower = texto.toLowerCase().trim();
        // Normalizar para separar los caracteres de sus tildes/diacríticos
        String normalizado = java.text.Normalizer.normalize(lower, java.text.Normalizer.Form.NFD);
        // Eliminar todos los caracteres diacríticos (marcas de acentos)
        return normalizado.replaceAll("\\p{M}", "");
    }

    private static String texto(Map<String, Object> o, String key) {
        Object value = o.get(key);
        return value != null ? value.toString() : null;
    }

    private static int pendientes(Map<String, Object> o) {
        Object value = o.get("pendientes");
        return value instanceof Number ? ((Number) value).intValue() : 0;
    }

    private static boolean filtroTexto(String filtro, String valor) {
        return filtro == null || filtro.trim().isEmpty()
                || (valor != null && valor.toLowerCase().contains(filtro.toLowerCase()));
    }

    private java.time.LocalDate parsePortalDate(String dateStr) {
        if (dateStr == null || dateStr.trim().isEmpty()) {
            return null;
        }
        try {
            String datePart = dateStr.trim().split("\\s+")[0];
            String[] parts = datePart.split("/");
            if (parts.length == 3) {
                int day = Integer.parseInt(parts[0]);
                int month = Integer.parseInt(parts[1]);
                int year = Integer.parseInt(parts[2]);
                return java.time.LocalDate.of(year, month, day);
            }
        } catch (Exception e) {
            log.warn("[AudatexService] No se pudo parsear la fecha del portal '{}': {}", dateStr, e.getMessage());
        }
        return null;
    }

    private java.time.LocalDate parseFilterDate(String isoDate) {
        if (isoDate == null || isoDate.trim().isEmpty()) {
            return null;
        }
        try {
            return java.time.LocalDate.parse(isoDate.trim());
        } catch (Exception e) {
            log.warn("[AudatexService] No se pudo parsear la fecha de filtro '{}': {}", isoDate, e.getMessage());
        }
        return null;
    }

    public void syncRange(String desde, String hasta) {
        log.info("[AudatexService] Sincronizando rango desde={} hasta={}...", desde, hasta);
        java.time.LocalDateTime syncInicio = java.time.LocalDateTime.now();
        try {
            List<Map<String, Object>> ops = client.buscarTodasOportunidades(desde, hasta);
            int insertadas = 0;
            int actualizadas = 0;

            for (Map<String, Object> op : ops) {
                try {
                    String wan = texto(op, "wan");
                    if (wan == null || wan.isEmpty())
                        continue;

                    String armadora = texto(op, "armadora");
                    String aseguradora = texto(op, "aseguradora");
                    String cotizacionId = texto(op, "cotizacionId");
                    String taller = texto(op, "taller");
                    String poliza = texto(op, "poliza");
                    String siniestro = texto(op, "siniestro");
                    String matricula = texto(op, "matricula");
                    String fechaCotizacion = texto(op, "fechaCotizacion");
                    Integer pendientes = pendientes(op);

                    // Fetch detalle para modelo y año (opcional para sync rápido)
                    java.util.Map<String, Object> detalles = client.obtenerDetallesDeCotizacion(wan);
                    String modelo = null;
                    String anio = null;
                    String repuestosJson = null;

                    if (detalles != null) {
                        if (detalles.get("datosCotizacion") instanceof java.util.Map) {
                            java.util.Map<String, String> dt = (java.util.Map<String, String>) detalles
                                    .get("datosCotizacion");
                            if (dt.containsKey("Modelo") && !dt.get("Modelo").trim().isEmpty()) {
                                modelo = dt.get("Modelo");
                            } else if (dt.containsKey("Descripción") && !dt.get("Descripción").trim().isEmpty()) {
                                modelo = dt.get("Descripción");
                            }
                            if (dt.containsKey("Año Modelo"))
                                anio = dt.get("Año Modelo");
                        }
                        try {
                            repuestosJson = objectMapper.writeValueAsString(detalles);
                        } catch (Exception e) {
                        }
                    }

                    // JOOQ Upsert con try-catch individual para evitar abortar el batch por
                    // DataTruncation
                    try {
                        int affected = upsertOportunidad(op, modelo, anio, repuestosJson);

                        if (affected == 1)
                            insertadas++;
                        else if (affected == 2)
                            actualizadas++;

                        if (affected > 0) {
                            java.util.Map<String, Object> delta = new java.util.HashMap<>(op);
                            delta.put("modelo", modelo);
                            delta.put("anio", anio);
                            boolean isCerrada = pendientes != null && pendientes == 0;
                            delta.put("estado", isCerrada ? "CERRADA" : "ACTIVA");
                            delta.put("cerrada", isCerrada);
                            if (detalles != null) {
                                if (detalles.get("repuestos") != null) {
                                    delta.put("repuestos", detalles.get("repuestos"));
                                }
                                if (detalles.get("datosCotizacion") != null) {
                                    delta.put("datosCotizacion", detalles.get("datosCotizacion"));
                                }
                            }
                            enrichConMatchInventario(java.util.List.of(delta));
                            com.rodiejacontable.rodiejacontable.integration.audatex.controller.AudatexController
                                    .emitirDelta(delta);
                        }
                    } catch (Exception dbEx) {
                        log.warn("[AudatexService] Error guardando oportunidad WAN {}: {}", wan, dbEx.getMessage());
                    }
                } catch (Exception exFila) {
                    log.warn("[AudatexService] Error procesando oportunidad en syncRange: {}", exFila.getMessage());
                }
            }
            int cerrados = markStaleAsClosed(24);
            int cerradosEnRango = markStaleInRangeNotSeenSince(syncInicio, desde, hasta);
            log.info(
                    "[AudatexService] Sync finalizado. Insertadas: {}, Actualizadas: {}, CERRADA stale: {}, CERRADA en rango: {}",
                    insertadas, actualizadas, cerrados, cerradosEnRango);
        } catch (Exception e) {
            log.error("[AudatexService] Error en syncRange: {}", e.getMessage(), e);
        }
    }

    /**
     * Dispara sync de 30 días en background. Retorna de inmediato si no hay otro
     * sync en curso.
     */

    private final java.util.concurrent.atomic.AtomicBoolean syncPedidosIncrementalEnCurso = new java.util.concurrent.atomic.AtomicBoolean(false);

    private com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado mapearEstatus(String estatus) {
        if (estatus == null || estatus.trim().isEmpty()) return null;
        String e = estatus.trim().toLowerCase();
        if (e.contains("esperando") || e.contains("aguardando") || e.contains("cotizado")) {
            return com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.Aguardando_Confirmación;
        }
        if (e.contains("proceso") || e.contains("procesamiento")) {
            return com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.En_procesamiento;
        }
        if (e.contains("cancel")) {
            return com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.Cancelado;
        }
        if (e.contains("entregado")) {
            return com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.Entregado;
        }
        if (e.contains("recibido")) {
            return com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.Recibido;
        }
        return null;
    }

    public boolean iniciarSyncPedidosIncremental() {
        if (!syncPedidosIncrementalEnCurso.compareAndSet(false, true)) {
            log.info("[AudatexService] Sync de pedidos incremental ya en curso");
            return false;
        }
        java.time.LocalDate hoy = java.time.LocalDate.now();
        java.time.LocalDate desde = hoy.minusDays(SYNC_INCREMENTAL_DIAS);
        java.time.format.DateTimeFormatter fmt = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String desdeStr = desde.format(fmt);
        String hastaStr = hoy.format(fmt);

        Thread t = new Thread(() -> {
            try {
                log.info("[AudatexService] Sync pedidos incremental iniciado ({} → {})", desdeStr, hastaStr);
                syncPedidosRange(desdeStr, hastaStr);
            } finally {
                syncPedidosIncrementalEnCurso.set(false);
            }
        }, "audatex-sync-pedidos");
        t.setDaemon(true);
        t.start();
        return true;
    }

    private void syncPedidosRange(String desde, String hasta) {
        try {
            client.buscarTodosPedidosStreaming(desde, hasta, page -> {
                for (Map<String, Object> pedido : page) {
                    try {
                        String wan = (String) pedido.get("wan");
                        if (wan == null || wan.isEmpty()) continue;
                        
                        String aseguradora = (String) pedido.get("aseguradora");
                        String numeroPedido = (String) pedido.get("numeroPedido");
                        String cotizacionId = (String) pedido.get("cotizacionId");
                        String siniestro = (String) pedido.get("siniestro");
                        
                        // Parsear total del pedido
                        java.math.BigDecimal totalPedido = java.math.BigDecimal.ZERO;
                        Object totalObj = pedido.get("totalPedido");
                        if (totalObj instanceof Number) {
                            totalPedido = java.math.BigDecimal.valueOf(((Number) totalObj).doubleValue());
                        }
                        
                        // Mapear estatus del portal al enum
                        String estatusPortal = (String) pedido.get("estatus");
                        com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado estadoEnum = mapearEstatus(estatusPortal);
                        
                        // Check if it exists
                        com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos existing = audatexPedidosRepository.buscarPorWan(wan);
                        
                        if (existing != null) {
                            existing.setUltimaVezVisto(java.time.LocalDateTime.now());
                            if (numeroPedido != null && !numeroPedido.isEmpty()) {
                                existing.setNumeroPedido(numeroPedido);
                            }
                            existing.setTotalPedido(totalPedido);
                            if (estadoEnum != null) existing.setEstado(estadoEnum);
                            existing.setDetalleJson(objectMapper.writeValueAsString(pedido));
                            audatexPedidosRepository.actualizarSync(existing);
                        } else {
                            com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos nuevo = new com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos();
                            nuevo.setWan(wan);
                            nuevo.setAseguradora(aseguradora);
                            nuevo.setNumeroPedido(numeroPedido);
                            nuevo.setCotizacionId(cotizacionId != null ? cotizacionId : "COT-DESC");
                            nuevo.setSiniestro(siniestro);
                            nuevo.setTotalPedido(totalPedido);
                            nuevo.setEstado(estadoEnum != null ? estadoEnum : com.rodiejacontable.database.jooq.enums.AudatexPedidosEstado.Aguardando_Confirmación);
                            nuevo.setUltimaVezVisto(java.time.LocalDateTime.now());
                            nuevo.setDetalleJson(objectMapper.writeValueAsString(pedido));
                            existing = audatexPedidosRepository.insertarSync(nuevo);
                        }
                        
                        // Scrape items for this order and replace in DB
                        if (existing.getId() != null && wan != null && !wan.isEmpty()) {
                            Map<String, Object> detalleRes = client.buscarDetallePedido(wan);
                            @SuppressWarnings("unchecked")
                            List<Map<String, String>> detalles = (List<Map<String, String>>) detalleRes.get("repuestos");
                            @SuppressWarnings("unchecked")
                            Map<String, String> datosCotizacion = (Map<String, String>) detalleRes.get("datosCotizacion");
                            
                            if (!detalles.isEmpty() || !datosCotizacion.isEmpty()) {
                                audatexPedidoItemsRepository.deleteByPedidoId(existing.getId());
                                List<com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems> itemsToSave = new ArrayList<>();
                                for (Map<String, String> d : detalles) {
                                    com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems item = new com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems();
                                    item.setPedidoId(existing.getId());
                                    item.setRepuestoId(0); // Unmatched for now
                                    item.setTipoPieza(d.get("Estado"));
                                    item.setDescripcion(d.get("No. Parte") + " - " + d.get("Descripción"));
                                    item.setCantidad(1); // Default to 1, portal doesn't show quantity easily in this view
                                    item.setPrecioOfrecido(java.math.BigDecimal.ZERO);
                                    String rawPrecio = d.get("Precio").replace("₡", "").trim();
                                    rawPrecio = rawPrecio.replace(" ", "");
                                    int lastComma = rawPrecio.lastIndexOf(',');
                                    int lastDot = rawPrecio.lastIndexOf('.');
                                    if (lastComma > lastDot) {
                                        rawPrecio = rawPrecio.replace(".", "").replace(",", ".");
                                    } else if (lastDot > lastComma) {
                                        rawPrecio = rawPrecio.replace(",", "");
                                    }
                                    String precioStr = rawPrecio.replaceAll("[^0-9.]", "");
                                    try {
                                        if (precioStr != null && !precioStr.isEmpty()) {
                                            item.setPrecioOfrecido(new java.math.BigDecimal(precioStr));
                                        }
                                    } catch (Exception ignored) { }
                                    itemsToSave.add(item);
                                }
                                audatexPedidoItemsRepository.saveAll(itemsToSave);
                                pedido.put("items", itemsToSave);

                                // Si el portal no traía total_pedido (venía en 0.0), calcular la suma de los ítems
                                BigDecimal sumItems = BigDecimal.ZERO;
                                for (com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems it : itemsToSave) {
                                    if (it.getPrecioOfrecido() != null) {
                                        BigDecimal cant = it.getCantidad() != null ? new BigDecimal(it.getCantidad()) : BigDecimal.ONE;
                                        sumItems = sumItems.add(it.getPrecioOfrecido().multiply(cant));
                                    }
                                }
                                if (sumItems.compareTo(BigDecimal.ZERO) > 0 && (existing.getTotalPedido() == null || existing.getTotalPedido().compareTo(BigDecimal.ZERO) == 0)) {
                                    existing.setTotalPedido(sumItems);
                                    pedido.put("totalPedido", sumItems);
                                }

                                if (datosCotizacion != null && !datosCotizacion.isEmpty()) {
                                    pedido.put("datosCotizacion", datosCotizacion);
                                }
                                existing.setDetalleJson(objectMapper.writeValueAsString(pedido));
                                audatexPedidosRepository.actualizarSync(existing);
                            }
                        }
                        
                        // Prepare map for SSE
                        Map<String, Object> delta = new java.util.HashMap<>(pedido);
                        delta.put("isNew", existing == null);
                        com.rodiejacontable.rodiejacontable.integration.audatex.controller.AudatexController.emitirDeltaPedido(delta);
                        
                    } catch (Exception ex) {
                        log.error("[AudatexService] Error procesando pedido WAN={}: {}", pedido.get("wan"), ex.getMessage());
                    }
                }
            });
        } catch (java.io.IOException e) {
            log.error("[AudatexService] Fallo conectando a Audatex en sync incremental: {}", e.getMessage());
        }
    }

    public int asignarUsuarioAOportunidad(String wan, String cotizacionId, Integer userId) {
        log.info("[AudatexService] Asignando usuario {} a oportunidad wan={} cotizacionId={}", userId, wan, cotizacionId);
        return audatexOportunidadesSyncRepository.asignarUsuario(wan, cotizacionId, userId);
    }

    public void syncOportunidadesAsignadasSinPedido() {
        log.info("[AudatexService] Ejecutando sincronización de oportunidades asignadas sin pedido (cada 5 min)...");
        List<Map<String, Object>> opsAsignadas = audatexOportunidadesSyncRepository.findOportunidadesAsignadasSinPedido();
        if (opsAsignadas == null || opsAsignadas.isEmpty()) {
            log.debug("[AudatexService] No hay oportunidades activas con usuario asignado pendientes de pedido.");
            return;
        }

        log.info("[AudatexService] Procesando {} oportunidades asignadas pendientes de pedido...", opsAsignadas.size());

        for (Map<String, Object> op : opsAsignadas) {
            String wan = texto(op, "wan");
            if (wan == null || wan.isEmpty()) continue;

            String cotizacionId = texto(op, "cotizacion_id");
            Integer userId = op.get("user_id") != null ? ((Number) op.get("user_id")).intValue() : null;

            try {
                // 1. Verificar si en el portal de Audatex ya se convirtió en pedido
                Map<String, Object> detallePedido = client.buscarDetallePedido(wan);
                @SuppressWarnings("unchecked")
                List<Map<String, String>> repuestosPedido = detallePedido != null && detallePedido.get("repuestos") instanceof List
                        ? (List<Map<String, String>>) detallePedido.get("repuestos")
                        : java.util.Collections.emptyList();

                if (!repuestosPedido.isEmpty()) {
                    log.info("[AudatexService] ¡Oportunidad WAN {} confirmada como PEDIDO en portal con {} ítems! Asignando a usuario {}", wan, repuestosPedido.size(), userId);
                    
                    @SuppressWarnings("unchecked")
                    Map<String, String> datosCot = detallePedido.get("datosCotizacion") instanceof Map 
                            ? (Map<String, String>) detallePedido.get("datosCotizacion") : java.util.Collections.emptyMap();
                    
                    BigDecimal totalPedido = BigDecimal.ZERO;
                    for (Map<String, String> rItem : repuestosPedido) {
                        try {
                            String precioStr = rItem.get("Precio");
                            if (precioStr != null) {
                                String clean = precioStr.replaceAll("[^0-9.,]", "").replace(",", ".");
                                totalPedido = totalPedido.add(new BigDecimal(clean));
                            }
                        } catch (Exception ignored) {}
                    }

                    AudatexPedidos existing = audatexPedidosRepository.buscarPorWan(wan);
                    if (existing == null) {
                        AudatexPedidos nuevo = new AudatexPedidos();
                        nuevo.setWan(wan);
                        nuevo.setCotizacionId(cotizacionId != null ? cotizacionId : "COT-" + wan);
                        nuevo.setSiniestro(texto(op, "siniestro"));
                        nuevo.setAseguradora(texto(op, "aseguradora"));
                        nuevo.setVehiculo(datosCot.getOrDefault("Marca", texto(op, "armadora")) + " " + datosCot.getOrDefault("Modelo", texto(op, "modelo")));
                        nuevo.setTotalPedido(totalPedido);
                        nuevo.setEstado(AudatexPedidosEstado.Aguardando_Confirmación);
                        nuevo.setUltimaVezVisto(java.time.LocalDateTime.now());
                        nuevo.setDetalleJson(objectMapper.writeValueAsString(detallePedido));
                        existing = audatexPedidosRepository.insertarSync(nuevo, userId);
                    } else {
                        if (userId != null) {
                            audatexPedidosRepository.asignarEmpleado(existing.getId(), userId, null);
                        }
                    }

                    // Guardar ítems del pedido
                    if (existing != null && existing.getId() != null) {
                        audatexPedidoItemsRepository.deleteByPedidoId(existing.getId());
                        List<AudatexPedidoItems> items = new ArrayList<>();
                        for (Map<String, String> rItem : repuestosPedido) {
                            AudatexPedidoItems it = new AudatexPedidoItems();
                            it.setPedidoId(existing.getId());
                            it.setRepuestoId(0);
                            it.setDescripcion(rItem.get("Descripción"));
                            it.setTipoPieza(rItem.get("No. Parte"));
                            try {
                                String p = rItem.get("Precio");
                                if (p != null) {
                                    it.setPrecioOfrecido(new BigDecimal(p.replaceAll("[^0-9.,]", "").replace(",", ".")));
                                } else {
                                    it.setPrecioOfrecido(BigDecimal.ZERO);
                                }
                            } catch (Exception e) {
                                it.setPrecioOfrecido(BigDecimal.ZERO);
                            }
                            items.add(it);
                        }
                        audatexPedidoItemsRepository.saveAll(items);
                    }
                    continue;
                }

                // 2. Si todavía no es pedido, refrescar los datos de la cotización y hacer upsert
                Map<String, Object> detallesCot = client.obtenerDetallesDeCotizacion(wan);
                String modelo = null;
                String anio = null;
                String repuestosJson = null;
                Integer pendientes = op.get("pendientes") != null ? ((Number) op.get("pendientes")).intValue() : 0;

                if (detallesCot != null) {
                    if (detallesCot.get("datosCotizacion") instanceof Map) {
                        @SuppressWarnings("unchecked")
                        Map<String, String> dt = (Map<String, String>) detallesCot.get("datosCotizacion");
                        if (dt.containsKey("Modelo")) modelo = dt.get("Modelo");
                        if (dt.containsKey("Año Modelo")) anio = dt.get("Año Modelo");
                    }
                    repuestosJson = objectMapper.writeValueAsString(detallesCot);
                }

                audatexOportunidadesSyncRepository.upsertOportunidad(
                    wan,
                    texto(op, "armadora"),
                    texto(op, "aseguradora"),
                    cotizacionId,
                    texto(op, "taller"),
                    texto(op, "poliza"),
                    texto(op, "siniestro"),
                    texto(op, "matricula"),
                    modelo,
                    anio,
                    texto(op, "fecha_cotizacion"),
                    pendientes,
                    repuestosJson
                );
                // Asegurar que user_id se mantenga
                if (userId != null) {
                    audatexOportunidadesSyncRepository.asignarUsuario(wan, cotizacionId, userId);
                }
                log.info("[AudatexService] Oportunidad asignada WAN {} refrescada y confirmada.", wan);

            } catch (Exception e) {
                log.warn("[AudatexService] Error en sync de oportunidad asignada WAN {}: {}", wan, e.getMessage());
            }
        }
    }

    public void syncItemsParaEntregados() {
        new Thread(() -> {
            try {
                List<com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos> pedidos = audatexPedidosRepository.findAll();
                
                for (com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidos pedido : pedidos) {
                    if (pedido.getWan() == null || pedido.getWan().isEmpty()) continue;
                    
                    try {
                        Map<String, Object> detalleRes = client.buscarDetallePedido(pedido.getWan());
                        @SuppressWarnings("unchecked")
                        List<Map<String, String>> detalles = (List<Map<String, String>>) detalleRes.get("repuestos");
                        @SuppressWarnings("unchecked")
                        Map<String, String> datosCotizacion = (Map<String, String>) detalleRes.get("datosCotizacion");
                        
                        if (!detalles.isEmpty() || !datosCotizacion.isEmpty()) {
                            audatexPedidoItemsRepository.deleteByPedidoId(pedido.getId());
                            List<com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems> itemsToSave = new ArrayList<>();
                            for (Map<String, String> d : detalles) {
                                com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems item = new com.rodiejacontable.database.jooq.tables.pojos.AudatexPedidoItems();
                                item.setPedidoId(pedido.getId());
                                item.setRepuestoId(0);
                                item.setTipoPieza(d.get("Estado"));
                                item.setDescripcion(d.get("No. Parte") + " - " + d.get("Descripción"));
                                item.setCantidad(1);
                                item.setPrecioOfrecido(java.math.BigDecimal.ZERO);
                                String rawPrecio = d.get("Precio").replace("₡", "").trim();
                                rawPrecio = rawPrecio.replace(" ", "");
                                int lastComma = rawPrecio.lastIndexOf(',');
                                int lastDot = rawPrecio.lastIndexOf('.');
                                if (lastComma > lastDot) {
                                    rawPrecio = rawPrecio.replace(".", "").replace(",", ".");
                                } else if (lastDot > lastComma) {
                                    rawPrecio = rawPrecio.replace(",", "");
                                }
                                String precioStr = rawPrecio.replaceAll("[^0-9.]", "");
                                try {
                                    if (!precioStr.isEmpty()) {
                                        item.setPrecioOfrecido(new java.math.BigDecimal(precioStr));
                                    }
                                } catch (Exception ignored) { }
                                itemsToSave.add(item);
                            }
                            audatexPedidoItemsRepository.saveAll(itemsToSave);
                            try {
                                java.util.Map<String, Object> jsonMap = objectMapper.readValue(pedido.getDetalleJson(), new com.fasterxml.jackson.core.type.TypeReference<java.util.Map<String, Object>>(){});
                                jsonMap.put("items", itemsToSave);
                                if (datosCotizacion != null && !datosCotizacion.isEmpty()) {
                                    jsonMap.put("datosCotizacion", datosCotizacion);
                                }
                                pedido.setDetalleJson(objectMapper.writeValueAsString(jsonMap));
                                audatexPedidosRepository.actualizarSync(pedido);
                            } catch (Exception ex) {
                                log.error("Error actualizando detalle_json con items para {}: {}", pedido.getNumeroPedido(), ex.getMessage());
                            }
                            log.info("Synced items for pedido {}", pedido.getNumeroPedido());
                            Thread.sleep(1000); // polite delay
                        }
                    } catch (Exception e) {
                        log.error("Failed to sync items for pedido {}: {}", pedido.getNumeroPedido(), e.getMessage());
                    }
                }
                log.info("Finished syncing historical items");
            } catch (Exception e) {
                log.error("Error in historical items sync", e);
            }
        }).start();
    }

    public boolean iniciarSyncIncremental() {
        if (!syncIncrementalEnCurso.compareAndSet(false, true)) {
            log.info("[AudatexService] Sync incremental ya en curso — ignorando solicitud duplicada");
            return false;
        }
        java.time.LocalDate hoy = java.time.LocalDate.now();
        java.time.LocalDate desde = hoy.minusDays(SYNC_INCREMENTAL_DIAS);
        java.time.format.DateTimeFormatter fmt = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String desdeStr = desde.format(fmt);
        String hastaStr = hoy.format(fmt);

        Thread t = new Thread(() -> {
            try {
                log.info("[AudatexService] Sync incremental 30d iniciado ({} → {})", desdeStr, hastaStr);
                syncRange(desdeStr, hastaStr);
            } finally {
                syncIncrementalEnCurso.set(false);
            }
        }, "audatex-sync-incremental");
        t.setDaemon(true);
        t.start();
        return true;
    }

    public boolean isSyncIncrementalEnCurso() {
        return syncIncrementalEnCurso.get();
    }

    /**
     * Tras un sync de rango: cierra ACTIVAS en ventana de fechas que no fueron
     * vistas en esta pasada.
     */
    private int markStaleInRangeNotSeenSince(java.time.LocalDateTime syncInicio, String desde, String hasta) {
        java.time.LocalDate desdeDate = parsePortalDate(desde);
        java.time.LocalDate hastaDate = parsePortalDate(hasta);
        if (desdeDate == null && desde != null)
            desdeDate = parseFilterDateFromDdMmYyyy(desde);
        if (hastaDate == null && hasta != null)
            hastaDate = parseFilterDateFromDdMmYyyy(hasta);

        List<Map<String, Object>> candidatas = audatexOportunidadesSyncRepository.findCandidatasStale(syncInicio);

        int cerrados = 0;
        for (Map<String, Object> row : candidatas) {
            String fechaCot = row.get("fecha_cotizacion") != null ? row.get("fecha_cotizacion").toString() : null;
            java.time.LocalDate fecha = parsePortalDate(fechaCot);
            if (fecha == null)
                continue;
            if (desdeDate != null && fecha.isBefore(desdeDate))
                continue;
            if (hastaDate != null && fecha.isAfter(hastaDate))
                continue;

            String wan = row.get("wan").toString();
            int n = audatexOportunidadesSyncRepository.markAsClosed(wan);
            if (n > 0) {
                cerrados++;
                java.util.Map<String, Object> delta = new java.util.HashMap<>();
                delta.put("wan", wan);
                delta.put("cotizacionId", row.get("cotizacion_id"));
                delta.put("estado", "CERRADA");
                delta.put("cerrada", true);
                com.rodiejacontable.rodiejacontable.integration.audatex.controller.AudatexController.emitirDelta(delta);
            }
        }
        return cerrados;
    }

    private java.time.LocalDate parseFilterDateFromDdMmYyyy(String dateStr) {
        if (dateStr == null || dateStr.trim().isEmpty())
            return null;
        try {
            java.time.format.DateTimeFormatter fmt = java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy");
            return java.time.LocalDate.parse(dateStr.trim().split("\\s+")[0], fmt);
        } catch (Exception e) {
            return null;
        }
    }

    private int upsertOportunidad(Map<String, Object> op, String modelo, String anio, String repuestosJson) {
        String wan = texto(op, "wan");
        String armadora = texto(op, "armadora");
        String aseguradora = texto(op, "aseguradora");
        String cotizacionId = texto(op, "cotizacionId");
        String taller = texto(op, "taller");
        String poliza = texto(op, "poliza");
        String siniestro = texto(op, "siniestro");
        String matricula = texto(op, "matricula");
        String fechaCotizacion = texto(op, "fechaCotizacion");
        Integer pendientes = pendientes(op);

        return audatexOportunidadesSyncRepository.upsertOportunidad(
                wan, armadora, aseguradora, cotizacionId, taller, poliza, siniestro,
                matricula, modelo, anio, fechaCotizacion, pendientes, repuestosJson);
    }

    public int markStaleAsClosed(int hours) {
        return audatexOportunidadesSyncRepository.markStaleAsClosed(hours);
    }

    public List<Map<String, Object>> getOportunidadesFromDb() {
        return getOportunidadesFromDb(null, null, null, null, null);
    }

    public List<Map<String, Object>> getOportunidadesFromDb(
            String armadora,
            String aseguradora,
            String desde,
            String hasta,
            Integer minPendientes) {

        java.time.LocalDate desdeDate = parseFilterDate(desde);
        java.time.LocalDate hastaDate = parseFilterDate(hasta);
        if (desdeDate == null && desde != null)
            desdeDate = parseFilterDateFromDdMmYyyy(desde);
        if (hastaDate == null && hasta != null)
            hastaDate = parseFilterDateFromDdMmYyyy(hasta);

        List<Map<String, Object>> records = audatexOportunidadesSyncRepository.getOportunidadesActivas(armadora, aseguradora, minPendientes);

        List<Map<String, Object>> mapped = new java.util.ArrayList<>();
        for (Map<String, Object> r : records) {
            String fechaCot = r.get("fecha_cotizacion") != null ? r.get("fecha_cotizacion").toString() : null;
            java.time.LocalDate fecha = parsePortalDate(fechaCot);
            boolean tienePedido = r.get("pedido_id") != null || r.get("numero_pedido") != null;
            if (!tienePedido) {
                if (desdeDate != null && (fecha == null || fecha.isBefore(desdeDate)))
                    continue;
                if (hastaDate != null && (fecha == null || fecha.isAfter(hastaDate)))
                    continue;
            }

            Map<String, Object> m = mapDbRowToOportunidad(r);
            mapped.add(m);
        }
        enrichConMatchInventario(mapped);
        return mapped;
    }

    private Map<String, Object> mapDbRowToOportunidad(Map<String, Object> r) {
        Map<String, Object> m = new java.util.HashMap<>();
        m.put("wan", r.get("wan"));
        m.put("aseguradora", r.get("aseguradora"));
        m.put("cotizacionId", r.get("cotizacion_id"));
        m.put("taller", r.get("taller"));
        m.put("poliza", r.get("poliza"));
        m.put("siniestro", r.get("siniestro"));
        m.put("matricula", r.get("matricula"));
        m.put("armadora", r.get("armadora"));
        m.put("marca", r.get("armadora"));
        m.put("modelo", r.get("modelo"));
        m.put("anio", r.get("anio"));
        m.put("fechaCotizacion", r.get("fecha_cotizacion"));
        m.put("pendientes", r.get("pendientes"));
        m.put("estado", r.get("estado") != null ? r.get("estado").toString() : null);
        m.put("estado_interaccion", r.get("estado_interaccion") != null ? r.get("estado_interaccion").toString() : null);
        m.put("ultima_vez_visto", r.get("ultima_vez_visto"));
        m.put("pedidoId", r.get("pedido_id"));
        m.put("numeroPedido", r.get("numero_pedido"));
        m.put("pedidoEstado", r.get("pedido_estado"));
        m.put("totalPedido", r.get("total_pedido"));
        m.put("total_pedido", r.get("total_pedido"));
        m.put("porcentajeComision", r.get("porcentaje_comision"));
        m.put("porcentaje_comision", r.get("porcentaje_comision"));
        m.put("comisionCalculada", r.get("comision_calculada"));
        m.put("comision_calculada", r.get("comision_calculada"));
        Object opUid = r.get("user_id") != null ? r.get("user_id") : r.get("empleado_id");
        m.put("userId", opUid);
        m.put("usuarioId", opUid);
        m.put("empleadoId", opUid);
        m.put("usuarioNombre", r.get("usuario_nombre") != null ? r.get("usuario_nombre") : r.get("empleado_nombre"));
        m.put("empleadoNombre", r.get("empleado_nombre") != null ? r.get("empleado_nombre") : r.get("usuario_nombre"));

        Object json = r.get("detalle_json");
        if (json != null) {
            try {
                Map<String, Object> detalles = objectMapper.readValue(json.toString(),
                        new com.fasterxml.jackson.core.type.TypeReference<Map<String, Object>>() {
                        });
                m.put("repuestos", detalles.get("repuestos"));
                m.put("datosCotizacion", detalles.get("datosCotizacion"));
            } catch (Exception e) {
                log.error("[AudatexService] Error parseando detalle_json para WAN {}: {}", r.get("wan"), e.getMessage());
                m.put("repuestos", java.util.List.of());
                m.put("datosCotizacion", java.util.Map.of());
            }
        } else {
            m.put("repuestos", java.util.List.of());
            m.put("datosCotizacion", java.util.Map.of());
        }
        return m;
    }

    private List<Map<String, Object>> cacheRepVehiculo = null;
    private List<Map<String, Object>> cacheRepGenerico = null;
    private long lastCacheLoad = 0;

    private void loadInventarioCache() {
        if (System.currentTimeMillis() - lastCacheLoad > 60000 || cacheRepVehiculo == null) {
            cacheRepVehiculo = inventarioRepuestosRepository.getRepuestosConVehiculoOrigen();
            cacheRepGenerico = inventarioRepuestosRepository.getRepuestosGenericos();
            lastCacheLoad = System.currentTimeMillis();
        }
    }

    private void enrichConMatchInventario(List<Map<String, Object>> oportunidades) {
        if (oportunidades == null || oportunidades.isEmpty())
            return;

        loadInventarioCache();

        // Convertir a mapas para búsqueda O(1)
        Set<String> exactosSet = new java.util.HashSet<>();
        for (var r : cacheRepVehiculo) {
            String k = ((String) r.get("marca_nombre")).toLowerCase() + "|" 
                     + ((String) r.get("modelo_nombre")).toLowerCase() + "|" 
                     + r.get("anio_exacto");
            exactosSet.add(k);
        }

        Map<String, List<int[]>> genericosMap = new java.util.HashMap<>();
        for (var r : cacheRepGenerico) {
            String k = ((String) r.get("marca_nombre")).toLowerCase() + "|" 
                     + ((String) r.get("modelo_nombre")).toLowerCase();
            Number aInNum = (Number) r.get("anio_inicio");
            Number aFiNum = (Number) r.get("anio_fin");
            int aIn = aInNum != null ? aInNum.intValue() : 0;
            int aFi = aFiNum != null ? aFiNum.intValue() : 9999;
            genericosMap.computeIfAbsent(k, x -> new java.util.ArrayList<>()).add(new int[]{aIn, aFi});
        }

        for (Map<String, Object> o : oportunidades) {
            boolean hasMatch = false;
            
            String opMarca = (texto(o, "marca") != null ? texto(o, "marca") : texto(o, "armadora"));
            String opModelo = texto(o, "modelo");
            Integer opAnio = -1;
            try {
                opAnio = Integer.parseInt(texto(o, "anio"));
            } catch (Exception e) {}

            if (opMarca != null && opModelo != null) {
                String kExact = opMarca.toLowerCase() + "|" + opModelo.toLowerCase() + "|" + opAnio;
                if (exactosSet.contains(kExact)) {
                    hasMatch = true;
                } else {
                    String kGen = opMarca.toLowerCase() + "|" + opModelo.toLowerCase();
                    List<int[]> rangos = genericosMap.get(kGen);
                    if (rangos != null) {
                        for (int[] rango : rangos) {
                            if (opAnio >= rango[0] && opAnio <= rango[1]) {
                                hasMatch = true;
                                break;
                            }
                        }
                    }
                }
            }
            
            // Si no funcionó con los campos directos, intentar con coincideVehiculo() antiguo como fallback
            if (!hasMatch) {
                for (var r : cacheRepVehiculo) {
                    if (coincideVehiculo(o, (String) r.get("marca_nombre"), (String) r.get("modelo_nombre"), (Integer) r.get("anio_exacto"))) {
                        hasMatch = true;
                        break;
                    }
                }
                if (!hasMatch) {
                    for (var r : cacheRepGenerico) {
                        Number aInNum = (Number) r.get("anio_inicio");
                        Number aFiNum = (Number) r.get("anio_fin");
                        Integer aIn = aInNum != null ? aInNum.intValue() : null;
                        Integer aFi = aFiNum != null ? aFiNum.intValue() : null;
                        if (coincideVehiculoRango(o, (String) r.get("marca_nombre"), (String) r.get("modelo_nombre"), aIn, aFi)) {
                            hasMatch = true;
                            break;
                        }
                    }
                }
            }

            o.put("matchInventario", hasMatch);
        }
    }

    public void marcarOportunidadComoRevisada(String wan) {
        audatexOportunidadesSyncRepository.markAsRevisada(wan);
    }
}
