using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static Abstracciones.Modelos.Compra.Compra;

namespace Web.Services
{
    public class CompraService(HttpClient httpClient)
    {
        private readonly HttpClient _httpClient = httpClient;

        public async Task<(IEnumerable<CompraResponse> items, string? error)> Obtener(DateOnly? fechaInicio = null, DateOnly? fechaFin = null, decimal? montoMinimo = null)
        {
            var query = new List<string>();
            if (fechaInicio.HasValue) query.Add($"fechaInicio={fechaInicio:yyyy-MM-dd}");
            if (fechaFin.HasValue) query.Add($"fechaFin={fechaFin:yyyy-MM-dd}");
            if (montoMinimo.HasValue) query.Add($"montoMinimo={montoMinimo}");

            var url = "api/Compra" + (query.Count > 0 ? "?" + string.Join("&", query) : "");
            var response = await _httpClient.GetAsync(url);

            if (response.StatusCode == HttpStatusCode.NoContent)
                return ([], null);

            if (!response.IsSuccessStatusCode)
                return ([], await LeerMensajeError(response));

            var items = await response.Content.ReadFromJsonAsync<IEnumerable<CompraResponse>>() ?? [];
            return (items, null);
        }

        public async Task<CompraResponse?> Obtener(Guid id)
        {
            return await _httpClient.GetFromJsonAsync<CompraResponse>($"api/Compra/{id}");
        }

        public async Task<IEnumerable<DetalleCompraResponse>> ObtenerDetalle(Guid idCompra)
        {
            var response = await _httpClient.GetAsync($"api/Compra/{idCompra}/detalle");

            if (response.StatusCode == HttpStatusCode.NoContent)
                return [];

            response.EnsureSuccessStatusCode();
            return await response.Content.ReadFromJsonAsync<IEnumerable<DetalleCompraResponse>>() ?? [];
        }

        public async Task<(bool ok, string? error)> Agregar(CompraRequest compra)
        {
            var respuesta = await _httpClient.PostAsJsonAsync("api/Compra", compra);
            if (respuesta.IsSuccessStatusCode) return (true, null);
            return (false, await LeerMensajeError(respuesta));
        }

        public async Task<(bool ok, string? error)> Anular(Guid id)
        {
            var respuesta = await _httpClient.PatchAsync($"api/Compra/{id}/anular", null);
            if (respuesta.IsSuccessStatusCode) return (true, null);
            return (false, await LeerMensajeError(respuesta));
        }

        public async Task<(bool ok, string? error)> Reclasificar(Guid id, ReclasificarCompraRequest reclasificacion)
        {
            var respuesta = await _httpClient.PatchAsJsonAsync($"api/Compra/{id}/reclasificar", reclasificacion);
            if (respuesta.IsSuccessStatusCode) return (true, null);
            return (false, await LeerMensajeError(respuesta));
        }

        // Convierte la respuesta de error de la API en un texto para el usuario
        private static async Task<string?> LeerMensajeError(HttpResponseMessage respuesta)
        {
            try
            {
                var cuerpo = await respuesta.Content.ReadFromJsonAsync<JsonElement>();

                if (cuerpo.TryGetProperty("mensaje", out var mensaje))
                    return mensaje.GetString();

                if (cuerpo.TryGetProperty("errors", out var errores))
                    return string.Join(" ", errores.EnumerateObject()
                        .SelectMany(campo => campo.Value.EnumerateArray())
                        .Select(e => e.GetString()));

                return null;
            }
            catch { return null; }
        }
    }
}
