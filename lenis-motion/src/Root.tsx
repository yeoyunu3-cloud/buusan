import { Composition } from "remotion";
import { LenisIntro } from "./LenisIntro";
import { RouteDraw } from "./RouteDraw";
import { AIScan } from "./AIScan";
import { ColumnChart } from "./ColumnChart";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="LenisIntro" component={LenisIntro} durationInFrames={180} fps={30} width={1920} height={1080} />
      <Composition id="RouteDraw" component={RouteDraw} durationInFrames={210} fps={30} width={1920} height={1080} />
      <Composition id="AIScan" component={AIScan} durationInFrames={210} fps={30} width={1920} height={1080} />

      {/* 발표자료 막대 차트: 슬라이드의 차트 자리 크기 그대로 */}
      <Composition
        id="ChartCase"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1728}
        height={530}
        defaultProps={{
          legend: [{ label: "최단 경로", color: "#ED5C54" }, { label: "편한길로", color: "#1B64DA" }],
          barWidth: 130,
          bars: [
            { label: "계단", value: 1, display: "1곳", color: "#ED5C54", group: 0 },
            { label: "계단", value: 0, display: "0곳", color: "#1B64DA", group: 0 },
            { label: "최대 경사", value: 1, display: "약 30%", color: "#ED5C54", group: 1 },
            { label: "최대 경사", value: 0.5, display: "약 15%", color: "#1B64DA", group: 1 },
            { label: "가파른 구간", value: 1, display: "약 600m", color: "#ED5C54", group: 2 },
            { label: "가파른 구간", value: 0.76, display: "약 450m", color: "#1B64DA", group: 2 },
          ],
        }}
      />
      <Composition
        id="ChartSolve"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={580}
        height={580}
        defaultProps={{
          barWidth: 170,
          bars: [
            { label: "최단", sub: "빠른 길", value: 1, display: "약 160m", color: "#ED5C54" },
            { label: "편한길로", sub: "편한 길", value: 0.75, display: "약 120m", color: "#1B64DA" },
          ],
        }}
      />
      <Composition
        id="ChartResult"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1728}
        height={520}
        defaultProps={{
          dark: true,
          barWidth: 170,
          bars: [
            { label: "부산역 → 초량6동", sub: "캐리어", value: 0.2, display: "약 −5%", color: "#66A1FF" },
            { label: "초량6동 → 새부산병원", sub: "유아차", value: 1, display: "약 −25%", color: "#1B64DA" },
            { label: "부산역 → 이바구캠프", sub: "유아차 · 계단 없어짐", value: 0.8, display: "약 −20%", color: "#1B64DA" },
          ],
        }}
      />
      <Composition
        id="ChartModel"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={1144}
        height={520}
        defaultProps={{
          barWidth: 150,
          bars: [
            { label: "계단", sub: "가장 잘 찾음", value: 0.639, display: "약 0.6", color: "#1B64DA" },
            { label: "턱", sub: "사진 부족", value: 0.343, display: "약 0.3", color: "#66A1FF" },
            { label: "경사로", sub: "사진 부족", value: 0.318, display: "약 0.3", color: "#66A1FF" },
          ],
        }}
      />
      <Composition
        id="ChartFound"
        component={ColumnChart}
        durationInFrames={90}
        fps={30}
        width={944}
        height={520}
        defaultProps={{
          dark: true,
          title: "AI가 찾은 장애물 1,000개 이상",
          barWidth: 140,
          bars: [
            { label: "경사로", value: 1, display: "650+", color: "#66A1FF" },
            { label: "계단", value: 0.571, display: "370+", color: "#1B64DA" },
            { label: "턱", value: 0.08, display: "50+", color: "#ED5C54" },
          ],
        }}
      />
    </>
  );
};
