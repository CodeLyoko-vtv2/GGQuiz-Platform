// Máy chủ SMTP giả cho kiểm thử: không gửi gì ra ngoài. `behaviour.mode`:
//  "accept" nhận thư, "reject" từ chối người nhận (550), "drop" đứt kết nối sau khi đã nhận nội dung,
//  "stall" nhận nội dung rồi im lặng.
const net = require("node:net");

function startFakeSmtp(behaviour = { mode: "accept" }) {
  const messages = [];
  const sockets = new Set();

  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    socket.setEncoding("utf8");
    let buffer = "";
    let data = null;
    socket.write("220 fake.smtp ready\r\n");

    socket.on("data", (chunk) => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf("\r\n")) >= 0) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (data !== null) {
          if (line !== ".") {
            data.push(line);
            continue;
          }
          const text = data.join("\n");
          data = null;
          if (behaviour.mode === "drop") return socket.destroy();
          if (behaviour.mode === "stall") continue;
          messages.push(text);
          socket.write("250 queued\r\n");
          continue;
        }
        const verb = line.slice(0, 4).toUpperCase();
        if (verb === "EHLO" || verb === "HELO") socket.write("250 fake.smtp\r\n");
        else if (verb === "DATA") {
          data = [];
          socket.write("354 end with .\r\n");
        } else if (verb === "RCPT" && behaviour.mode === "reject") socket.write("550 no such mailbox\r\n");
        else if (verb === "QUIT") socket.end("221 bye\r\n");
        else socket.write("250 ok\r\n");
      }
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () =>
      resolve({
        port: server.address().port,
        behaviour,
        messages,
        close: () =>
          new Promise((done) => {
            sockets.forEach((socket) => socket.destroy());
            server.close(done);
          }),
      })
    );
  });
}

module.exports = { startFakeSmtp };
