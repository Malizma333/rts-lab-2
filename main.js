(function () {
  let latencies = "time,latency\n";
  let current = 0;
  const delay = 1000;

  function request() {
    lastRequestID++;
    const requestID = clientUUID + "-" + lastRequestID;
    const freshCar = $(
      $("#hotrod-log")
        .prepend(
          '<div class="fresh-car"><em>Dispatching a car...[req: ' +
            requestID +
            "]</em></div>",
        )
        .children()[0],
    );
    const headers = {
      baggage: "session=" + clientUUID + ", request=" + requestID,
    };
    console.log("sending headers", headers);

    // Use current URI as basepath for ajax requests
    var pathPrefix = window.location.pathname;
    pathPrefix = pathPrefix != "/" ? pathPrefix : "";
    const customer = ["123", "392", "731", "567"][
      Math.floor(Math.random() * 4)
    ];

    var config = {};
    $.ajax(pathPrefix + "/config?nonse=" + Math.random(), {
      method: "GET",
      success: function (data, textStatus) {
        console.log("config", data);
        config = data;
      },
    });

    const before = Date.now();
    $.ajax(
      pathPrefix + "/dispatch?customer=" + customer + "&nonse=" + Math.random(),
      {
        headers: headers,
        method: "GET",
        success: function (data, textStatus, xhr) {
          const after = Date.now();
          const traceResponse = xhr.getResponseHeader("traceresponse");
          const traceID = parseTraceResponse(traceResponse);
          console.log("response", data);
          console.log("traceResponse", traceResponse, "traceID", traceID);

          const duration = formatDuration(data.ETA);
          var traceLink = "";
          if (config && config["jaeger"]) {
            const jaeger = config["jaeger"];
            const findURL = `/search?limit=20&lookback=1h&service=frontend&tags=%7B%22driver%22%3A%22${data.Driver}%22%7D`;
            traceLink = ` [<a href="${jaeger}${findURL}" target="_blank">find trace</a>]`;
            if (traceID) {
              traceLink += ` [<a href="${jaeger}/trace/${traceID}" target="_blank">open trace</a>]`;
            }
          }
          latencies += `${new Date().toISOString()},${after - before}\n`;
          freshCar.html(
            `HotROD <b>${data.Driver}</b> arriving in ${duration} [req: ${requestID}, latency: ${after - before}ms] ${traceLink}`,
          );
        },
      },
    );
  }

  let intervalId = setInterval(() => {
    if (current < 300 * 1000) {
      current += delay;
      for (let i = 0; i < Math.round(delay / 1000); i++) {
        request();
      }
    } else {
      const file = `run-${delay}ms.csv`;
      var dataStr =
        "data:text/csv;charset=utf-8," + encodeURIComponent(latencies);
      var dlAnchorElem = document.createElement("a");
      dlAnchorElem.setAttribute("href", dataStr);
      dlAnchorElem.setAttribute("download", file);
      dlAnchorElem.click();
      dlAnchorElem.remove();

      clearInterval(intervalId);
    }
  }, delay);
})();
