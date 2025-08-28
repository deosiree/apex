FROM 10.17.196.52:12888/register:v0.1
COPY dist.tar.gz .
RUN tar -zxvf dist.tar.gz \
    && rm dist.tar.gz
