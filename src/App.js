import React, { useEffect, useState } from "react";
import DeckGL from "@deck.gl/react";
import { H3HexagonLayer } from "@deck.gl/geo-layers";

export default function App() {
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState(null);
  const [mode, setMode] = useState("composite");
  const [weight, setWeight] = useState(0.5);

  useEffect(() => {
    fetch("/data/h3_scores.geojson")
      .then(res => res.json())
      .then(json => {
        console.log("DATA LOADED", json);
        setData(json.features);
      });
  }, []);

  // 推荐系统（top10）
  const sorted = [...data].sort(
    (a, b) =>
      b.properties.composite_score * weight -
      a.properties.composite_score * weight
  );

  const top10 = sorted.slice(0, 10);

  const layer = new H3HexagonLayer({
    id: "h3",
    data: data,
    pickable: true,

    getHexagon: d => d.properties.h3_id,

    getFillColor: d => {
      const isTop = top10.find(
        x => x.properties.h3_id === d.properties.h3_id
      );

      // ⭐ 推荐区域高亮
      if (isTop) return [0, 0, 255];

      const score =
        mode === "baseline"
          ? d.properties.baseline_score
          : d.properties.composite_score;

      if (score > 20) return [0, 150, 0];
      if (score > 15) return [100, 200, 0];
      if (score > 10) return [255, 200, 0];
      if (score > 5) return [255, 100, 0];
      return [255, 0, 0];
    },

    onClick: info => setSelected(info.object)
  });

  return (
    <>
      {/* 按钮 */}
      <div style={{ position: "absolute", top: 10, left: 10, zIndex: 1 }}>
        <button onClick={() => setMode("baseline")}>Baseline</button>
        <button onClick={() => setMode("composite")}>Health</button>

        <div style={{ marginTop: 10 }}>
          <p>Preference Weight</p>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={weight}
            onChange={e => setWeight(Number(e.target.value))}
          />
        </div>
      </div>

      {/* 地图 */}
      <DeckGL
        initialViewState={{
          longitude: 121.47,
          latitude: 31.23,
          zoom: 10
        }}
        controller={true}
        layers={[layer]}
      />

      {/* 点击弹窗 */}
      {selected && (
        <div
          style={{
            position: "absolute",
            right: 20,
            top: 20,
            background: "white",
            padding: 10,
            zIndex: 1
          }}
        >
          <h3>Details</h3>
          <p>Score: {selected.properties.composite_score}</p>
          <p>Rent: {selected.properties.rent_band}</p>
          <p>Metro: {selected.properties.avg_metro_distance_m}</p>
        </div>
      )}
    </>
  );
}
