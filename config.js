// Конфигурация Finance Mini App: фиксированный API_URL и белый список доверенных хостов для ?api=
window.APP_CONFIG = {
  API_URL: "",
  // Разрешённые домены (или суффиксы с точкой) для query-параметра ?api= (защита от утечки initData)
  ALLOWED_API_HOSTS: [".onrender.com", ".fly.dev", ".railway.app", "localhost", "127.0.0.1"],
};

window.resolveSafeApiUrl = function resolveSafeApiUrl(raw) {
  var cfg = window.APP_CONFIG || {};
  var candidate = String(raw || cfg.API_URL || "").trim().replace(/\/$/, "");
  if (!candidate) return "";
  try {
    var u = new URL(candidate);
    var host = u.hostname.toLowerCase();
    var isLocal = host === "localhost" || host === "127.0.0.1";
    if (u.protocol !== "https:" && !isLocal) return "";
    if (cfg.API_URL && candidate === String(cfg.API_URL).trim().replace(/\/$/, "")) return candidate;
    var allowed = Array.isArray(cfg.ALLOWED_API_HOSTS) ? cfg.ALLOWED_API_HOSTS : [];
    var ok = allowed.some(function (rule) {
      var r = String(rule || "").toLowerCase();
      return r.startsWith(".") ? host.endsWith(r) : host === r;
    });
    return ok ? u.origin : "";
  } catch (e) {
    return "";
  }
};
