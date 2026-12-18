import QtQuick
import QtQuick.Window
import Quickshell.Io
import "Timeline.js" as Timeline

Item {
    id: root
    // Keep the existing standalone and lock host interface.
    property string fake: ""
    property real crt: 1
    property bool running: true
    property int clusterCount: 3
    property var files: []
    signal activity()
    signal outsideClicked()

    property var readings: [NaN, NaN, NaN, NaN, NaN]
    property real lastTotal: 0
    property real lastIdle: 0
    property string batteryStatus: ""
    property var animation: Timeline.initialState()
    property bool tree: false
    property bool online: false
    property real elapsed: 0

    function sample(line) {
        const p = line.trim().split(/\s+/)
        if (p.length !== 8) {
            readings = [NaN, NaN, NaN, NaN, NaN]
            online = false
            batteryStatus = ""
            return
        }
        online = p[7] === "1"
        const delta = Number(p[0]) - lastTotal
        const cpu = lastTotal && delta > 0 ? 100 * (1 - (p[1] - lastIdle) / delta) : NaN
        lastTotal = Number(p[0])
        lastIdle = Number(p[1])
        readings = [cpu, Number(p[2]), Number(p[3]), Number(p[4])/1000, Number(p[5])]
        batteryStatus = p[6]
    }

    Process {
        id: snapshot
        command: ["bash", Qt.resolvedUrl("telemetry.sh").toString().replace(/^file:\/\//, "")]
        stdout: StdioCollector { onStreamFinished: root.sample(text) }
    }
    Timer {
        interval: 4000
        running: root.running
        repeat: true
        triggeredOnStart: true
        onTriggered: if (!snapshot.running) snapshot.running = true
        onRunningChanged: if (!running) root.lastTotal = 0
    }
    FrameAnimation {
        running: root.running && root.visible
        onTriggered: {
            const dt = Math.min(frameTime, 0.1)
            Timeline.advance(root.animation,root.readings,dt)
            root.elapsed = root.animation.clock
            panel.requestPaint()
        }
    }
    Item {
        id: display
        anchors.fill: parent
        Canvas {
            id: panel
            anchors.fill: parent
            onPaint: {
                const ctx = getContext("2d")
                const k = Math.min(width/1440, height/900)
                if (!k) return
                ctx.reset()
                ctx.scale(k,k)
                Timeline.draw(ctx,width/k,height/k,root.animation,root.readings,root.batteryStatus,root.online,root.tree)
            }
        }
        Image {
            readonly property real k: Math.min(parent.width/1440,parent.height/900)
            x: 65*k; y: 55*k; width: 345*k; height: 57*k
            source: "temporal.svg"
            fillMode: Image.PreserveAspectFit
        }
    }
    ShaderEffect {
        anchors.fill: parent
        visible: root.crt > 0
        property real time: root.elapsed
        property real strength: root.crt
        property vector2d resolution: Qt.vector2d(width,height)
        property var source: ShaderEffectSource {
            sourceItem: display
            hideSource: root.crt > 0
            live: root.running && root.crt > 0
        }
        fragmentShader: Qt.resolvedUrl("crt.frag.qsb")
    }
    MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        onPositionChanged: root.activity()
        onClicked: mouse => {
            // Map the curved CRT surface back to the design coordinates.
            const u = 2*mouse.x/width-1, v = 2*mouse.y/height-1
            const k = Math.min(width/1440, height/900)
            const x = (1+u*(1+0.035*v*v*root.crt))*width/(2*k)
            const y = (1+v*(1+0.05*u*u*root.crt))*height/(2*k)
            const choice = Timeline.tabAt(width/k,x,y)
            if (choice < 0) root.outsideClicked()
            else {
                root.activity()
                root.tree = choice === 1
                panel.requestPaint()
            }
        }
    }
}
