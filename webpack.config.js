const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const CopyWebpackPlugin = require("copy-webpack-plugin");
const webpack = require("webpack");
const dotenv = require("dotenv");

module.exports = (env, argv) => {
  const isDevelopment = argv.mode === "development";

  const envFile = dotenv.config().parsed || {};

  const envKeys = Object.keys(envFile).reduce((prev, next) => {
    prev[`import.meta.env.${next}`] = JSON.stringify(envFile[next]);
    return prev;
  }, {});

  return {
    entry: {
      taskpane: "./src/taskpane/index.tsx",
      functions: "./src/functions/functions.js", // 👈 Add this line
    },
    output: {
      path: path.resolve(__dirname, "dist"),
      filename: "[name].js",
      clean: true,
    },
    resolve: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".json"],
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: "ts-loader",
          exclude: /node_modules/,
        },
        {
          test: /\.css$/,
          use: ["style-loader", "css-loader"],
        },
        {
          test: /\.(png|jpg|jpeg|gif|svg)$/,
          type: "asset/resource",
          generator: {
            filename: "assets/[name][ext]",
          },
        },
      ],
    },
    plugins: [

      new webpack.DefinePlugin(envKeys),
      new HtmlWebpackPlugin({
        template: "./src/taskpane/taskpane.html",
        filename: "taskpane.html",
        chunks: ["taskpane"],
      }),
      new CopyWebpackPlugin({
        patterns: [
          {
            from: "src/functions/functions.html",
            to: "functions.html",
          },
          {
            from: "src/functions/functions.js",
            to: "functions.js",
          },
          {
            from: "debug-taskpane.html",
            to: "debug-taskpane.html",
          },
        ],
      }),
      new CopyWebpackPlugin({
        patterns: [

          {
            from: "src/functions/functions.json",
            to: "functions.json",
          },
          {
            from: "assets",
            to: "assets",
            noErrorOnMissing: true,
          },
        ],
      }),
    ],
    devServer: {
      static: {
        directory: path.join(__dirname, "dist"),
      },
      host: "0.0.0.0",
      port: 3000,
      hot: true,
      https: true,
      allowedHosts: "all",
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Security-Policy":
          "frame-ancestors 'self' *.office.com *.officeapps.live.com *.sharepoint.com *.live.com; sandbox allow-scripts allow-same-origin allow-forms allow-popups",
        "X-Frame-Options": "ALLOWALL",
      },
      historyApiFallback: true,
    },
    devtool: isDevelopment ? "source-map" : false,
  };
};
