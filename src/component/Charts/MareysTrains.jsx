import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

/* ---------- SAFE TIME PARSER ---------- */
function parseAnyTime(t) {
  if (!t) return null;
  t = t.toString().trim().toUpperCase();
  if (/AM|PM/.test(t) && !t.includes(" ")) {
    t = t.replace(/(AM|PM)/, " $1");
  }
  return d3.timeParse("%I:%M %p")(t);
}

/* ---------- ROBUST FILTERS ---------- */
function dayMatch(train, day) {
  if (day === "all") return true;

  const v = (train.days || "").toLowerCase();

  if (day === "weekday") {
    return (
      v.includes("week") ||        // Weekday / Weekdays
      v.includes("mon") ||         // Mon-Fri
      v.includes("fri") ||         // Mon-Fri
      v.includes("mon-fri") ||     // Mon-Fri
      v.includes("monday")         // Monday-Friday
    );
  }

  if (day === "saturday") {
    return v.includes("sat");
  }

  if (day === "sunday") {
    return v.includes("sun");
  }

  return true;
}


function dirMatch(train, dir) {
  if (dir === "all") return true;
  const v = (train.direction || "").toLowerCase();
  if (dir === "north") return v.startsWith("n");
  if (dir === "south") return v.startsWith("s");
  return true;
}

const colors = {
  B: "#c03e1d",
  L: "#b77409",
  N: "#222"
};

export default function MareysTrains() {
  const svgRef = useRef();
  const tooltipRef = useRef();

  const [data, setData] = useState(null);
  const [day, setDay] = useState("all");
  const [dir, setDir] = useState("all");

  const width = 1100;
  const height = 2200;
  const margin = { top: 120, right: 30, bottom: 120, left: 60 };

  /* ---------- LOAD DATA ---------- */
  useEffect(() => {
    d3.text("/schedule.tsv").then(text => {
      const raw = d3.tsvParse(text);

      const stations = raw.columns
        .filter(c => c.startsWith("stop|"))
        .map(c => {
          const [, name, distance] = c.split("|");
          return { key: c, name, distance: +distance };
        });

      const trains = raw.map(d => ({
        number: d.number,
        type: d.type,
        direction: d.direction || "",
        days: d.days || "",
        stops: stations
          .map(s => ({
            station: s,
            time: parseAnyTime(d[s.key])
          }))
          .filter(s => s.time)
      }));

      setData({ trains, stations });
    });
  }, []);

  /* ---------- INIT SVG (ONCE) ---------- */
  useEffect(() => {
    const svg = d3.select(svgRef.current)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background", "white")
      .style("font", "10px sans-serif");

    svg.append("g").attr("class", "x-axis");
    svg.append("g").attr("class", "y-axis");
    svg.append("g").attr("class", "grid-y");
    svg.append("g").attr("class", "trains");
    svg.append("g").attr("class", "dots");

  }, []);

  /* ---------- DRAW / UPDATE ---------- */
  useEffect(() => {
    if (!data) return;

    const svg = d3.select(svgRef.current);

    const filtered = data.trains
      .filter(d => dayMatch(d, day) && dirMatch(d, dir))
      .filter(d => d.stops.length >= 2);

    /* ---------- SCALES ---------- */
    const x = d3.scaleLinear()
      .domain(d3.extent(data.stations, d => d.distance))
      .range([margin.left + 10, width - margin.right]);

    const start = new Date(2020, 0, 1, 4, 30);
    const end   = new Date(2020, 0, 2, 1, 30);

    const y = d3.scaleTime()
      .domain([start, end])
      .range([margin.top, height - margin.bottom]);

    const normalizeTime = t => {
      const d = new Date(start);
      d.setHours(t.getHours(), t.getMinutes());
      if (d < start) d.setDate(d.getDate() + 1);
      return d;
    };

    const line = d3.line()
      .x(d => x(d.station.distance))
      .y(d => y(normalizeTime(d.time)));

    /* ---------- Y GRID ---------- */
    svg.select(".grid-y")
      .attr("transform", `translate(${margin.left},0)`)
      .call(
        d3.axisLeft(y)
          .ticks(d3.timeHour.every(1))
          .tickSize(-(width - margin.left - margin.right))
          .tickFormat("")
      )
      .selectAll("line")
      .attr("stroke", "#ddd")
      .attr("stroke-dasharray", "2,2");

    /* ---------- Y AXIS ---------- */
    svg.select(".y-axis")
      .attr("transform", `translate(${margin.left},0)`)
      .call(
        d3.axisLeft(y)
          .ticks(d3.timeHour.every(1))
          .tickFormat(d3.timeFormat("%-I %p"))
      )
      .select(".domain")
      ?.remove();

    /* ---------- X AXIS ---------- */
    svg.select(".x-axis")
      .selectAll("*")
      .remove();

    svg.select(".x-axis")
      .selectAll("g")
      .data(data.stations)
      .join("g")
      .attr("transform", d => `translate(${x(d.distance)},0)`)
      .call(g => g.append("line")
        .attr("y1", margin.top)
        .attr("y2", height - margin.bottom)
        .attr("stroke-opacity", 0.2)
        .attr("stroke-dasharray", "2,3"))
      .call(g => g.append("text")
        .attr("transform", `translate(0,${margin.top}) rotate(-90)`)
        .attr("x", 10)
        .attr("dy", "0.35em")
        .text(d => d.name));

    /* ---------- TRAIN LINES (UPDATE SAFE) ---------- */
    svg.select(".trains")
      .selectAll("path")
      .data(filtered, d => d.number)
      .join(
        enter => enter.append("path")
          .attr("fill", "none")
          .attr("stroke", d => colors[d.type] || "#444")
          .attr("stroke-width", d => d.type === "B" ? 2.6 : 1.4)
          .attr("opacity", 0.9)
          .attr("d", d => line(d.stops)),
        update => update
          .attr("d", d => line(d.stops)),
        exit => exit.remove()
      );

    /* ---------- DOTS + HOVER ---------- */
    const tooltip = d3.select(tooltipRef.current);

    svg.select(".dots")
      .selectAll("circle")
      .data(filtered.flatMap(d =>
        d.stops.map(s => ({ ...s, train: d }))
      ))
      .join("circle")
      .attr("cx", d => x(d.station.distance))
      .attr("cy", d => y(normalizeTime(d.time)))
      .attr("r", 3)
      .attr("fill", "#111")
      .on("mousemove", (event, d) => {
        tooltip
          .style("display", "block")
          .style("left", event.pageX + 10 + "px")
          .style("top", event.pageY + 10 + "px")
          .html(
            `<b>${d.train.number}</b><br/>
             ${d.station.name}<br/>
             ${d3.timeFormat("%I:%M %p")(d.time)}`
          );
      })
      .on("mouseout", () => tooltip.style("display", "none"));

  }, [data, day, dir]);

  /* ---------- UI ---------- */
  return (
    <div style={{ position: "relative" }}>
      <div
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 10,
          background: "#fff",
          padding: "8px 12px",
          borderRadius: 6,
          boxShadow: "0 2px 6px rgba(0,0,0,.2)",
          display: "flex",
          gap: 8
        }}
      >
        {/* <select value={day} onChange={e => setDay(e.target.value)}>
         
          <option value="weekday">Weekdays</option>
          <option value="saturday">Saturday</option>
          <option value="sunday">Sunday</option>
        </select> */}

        <select value={dir} onChange={e => setDir(e.target.value)}>
          <option value="all">Either Direction</option>
          <option value="north">Northbound</option>
          <option value="south">Southbound</option>
        </select>
      </div>

      <div
        ref={tooltipRef}
        style={{
          position: "absolute",
          display: "none",
          background: "white",
          border: "1px solid #ccc",
          padding: "6px 8px",
          fontSize: 12,
          pointerEvents: "none"
        }}
      />

      <svg ref={svgRef} />
    </div>
  );
}
